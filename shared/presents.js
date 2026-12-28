/* 🎁 Presents between friends in the cabin (cabin.html): the decorations that can only be had from a friend, the wrapping
 * papers and the ready-made greetings.
 *
 * Kalle, 28 Dec 2026: "Win an extra decoration and send it, wrapped, to a friend's room." Three daily challenges on one day
 * win a present (the mailbox counts), and the player picks what is in it, the paper and a greeting. Never free text, because
 * children play here too. The friend sees a parcel on the floor, and what is in it only when it is unwrapped.
 *
 * shared/room.js needs this file first, as it needs shared/loft.js: THINGS go among its own things and stand on both floors.
 * A NEW DECORATION: its name in NAMES and its drawing in THINGS. A NEW PAPER: PAPERS. A NEW GREETING: SAYS. The mailbox only
 * keeps the ids, so nothing changes there: 2 to 12 small letters, and never reuse an old one. No DOM here. */
(function (root) {
  'use strict';
  function r(x, y, w, h, fill, rx, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function o(x, y, a, b, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function p(d, fill, stroke, w, more) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + (more ? ' ' + more : '') + '/>'; }
  function g(at, s) { return '<g transform="' + at + '">' + s + '</g>'; }
  function each(list, f) { return list.map(f).join(''); }
  function both(w, s) { return s + g('matrix(-1 0 0 1 ' + w + ' 0)', s); }
  function shade(w, h, a) { return o(w / 2, h - 6, a, 8, 'rgba(20,10,40,.28)'); }
  function eyes(x, y, d, s) { return each([-d, d], function (a) { return o(x + a, y, s, s * 1.2, '#2b2038') + o(x + a - s * .3, y - s * .5, s * .35, s * .35, '#fff'); }); }
  function star(x, y, s, fill) { return p('M0-10 2.900-3.500 10-3 4.600 1.700 6.200 8.700 0 5-6.200 8.700-4.600 1.700-10-3-2.900-3.500z', fill, null, 0, 'transform="translate(' + x + ' ' + y + ') scale(' + s + ')"'); }
  function heart(x, y, s, fill) { return p('M0 9C-14-1-9-11-3-9-1-8 0-6 0-5 0-6 1-8 3-9 9-11 14-1 0 9z', fill, null, 0, 'transform="translate(' + x + ' ' + y + ') scale(' + s + ')"'); }

  var NAMES = { teddy: 'Giant teddy bear', duck: 'Rubber duck', flamingo: 'Flamingo', lavalamp: 'Lava lamp', gnome: 'Garden gnome', horse: 'Rocking horse', robot: 'Tin robot', mushroom: 'Mushroom lamp', chest: 'Treasure chest', carousel: 'Little carousel', snowman: 'Snowman', dolls: 'Nesting dolls' };
  var doll = function (x, s, c, d) { // a nesting doll, its foot at y = 0, 70 x 120
    return g('translate(' + x + ' 170) scale(' + s + ')', p('M-20 0Q-40-22-35-52-30-72-24-84-26-120 0-120T24-84Q30-72 35-52 40-22 20 0z', c) + p('M-34-44Q0-26 34-44 38-20 20 0H-20Q-38-20-34-44z', d) + o(0, -92, 17, 18, '#ffe3cf') + p('M-17-96Q-14-112 0-111T17-96Q8-106 0-106T-17-96z', '#7a4426') +
      eyes(0, -91, 7, 2.6) + p('M-4-83q4 4 8 0', null, '#c8445c', 2) + o(-11, -85, 3.5, 2.5, '#ff9db0') + o(11, -85, 3.5, 2.5, '#ff9db0') + each([0, 72, 144, 216, 288], function (a) { return o(0, -31, 5, 8, '#fff', 'transform="rotate(' + a + ' 0 -23)"'); }) + o(0, -23, 4.5, 4.5, '#ffd23f'));
  };
  var pony = function (x, y, c) { return p('M' + x + ' 48V152', null, '#f0c04a', 4) + g('translate(' + x + ' ' + y + ')', p('M-22 4Q-24-10-8-10H6L14-26 24-20 28-10 20-6 18 8 22 26H15L10 10H-10L-14 26H-21z', c) + p('M8-12L14-27', null, '#ffd23f', 5) + r(-8, -13, 14, 9, '#e2405a', 3) + p('M-22 0q-9 4-6 14', null, '#ffd23f', 4) + o(19, -17, 1.8, 2.2, '#2b2038')); };
  // [width, height, drawing], the bottom is on the floor, as in shared/room.js
  var THINGS = {
    teddy: [170, 200, shade(170, 200, 74) + both(170, o(40, 32, 21, 21, '#a5632f') + o(40, 32, 11, 11, '#f0c79a')) + o(85, 138, 56, 54, '#b87238') + o(85, 146, 36, 38, '#f0c79a') + both(170, o(30, 122, 17, 32, '#a5632f', 'transform="rotate(28 30 122)"') + o(40, 178, 28, 20, '#a5632f') + o(36, 178, 14, 12, '#f0c79a')) +
      o(85, 64, 54, 47, '#b87238') + o(85, 80, 26, 20, '#f0c79a') + eyes(85, 58, 22, 6) + o(85, 71, 9, 6, '#4a2412') + p('M85 77v7M75 86q10 8 20 0', null, '#4a2412', 3) + p('M85 112L56 98v28zM85 112l29-14v28z', '#e2405a') + o(85, 112, 9, 9, '#b8243f') + heart(85, 148, 1.4, '#e2405a')],
    duck: [190, 170, shade(190, 170, 76) + p('M26 92Q8 84 14 66 40 78 66 78 92 90 120 84 176 88 170 122 164 162 96 162 26 162 22 118 22 104 26 92z', '#ffd23f') + p('M170 122Q164 162 96 162 40 162 26 136 90 156 170 122z', '#f0b01f') + p('M62 104Q104 92 122 112 112 140 80 136 62 128 62 104z', '#f7bf2a') + p('M70 116q18 8 36 2', null, '#d99a10', 3) +
      o(126, 52, 40, 40, '#ffd23f') + p('M158 50Q186 44 186 58T158 70Q150 60 158 50z', '#ff8a2a') + p('M158 60h24', null, '#c9590a', 3) + o(136, 42, 7, 9, '#2b2038') + o(134, 38, 2.5, 3, '#fff') + o(112, 34, 11, 7, '#fff', 'opacity=".5" transform="rotate(-35 112 34)"') + p('M118 14q4-12 14-8', null, '#ffd23f', 7)],
    flamingo: [150, 230, shade(150, 230, 46) + p('M78 132V222M78 222h18', null, '#e8588c', 6) + p('M66 130l-6 38 22 14', null, '#e8588c', 6) + p('M20 104Q24 78 62 78 112 76 112 108 110 142 68 142 34 140 8 118z', '#ff8fb8') + p('M26 106Q56 88 88 102 80 126 52 126 34 122 26 106z', '#ff6fa3') + p('M42 110q18 6 34-2', null, '#e8588c', 3) +
      p('M102 104Q130 84 112 62 96 42 108 24', null, '#ff8fb8', 15) + o(112, 24, 19, 17, '#ff8fb8') + p('M126 16Q146 20 138 44 130 38 124 34z', '#ffe9d6') + p('M138 32q2 8 0 12-5-3-8-6z', '#2b2038') + eyes(116, 20, 0, 3.6)],
    lavalamp: [110, 220, shade(110, 220, 40) + o(55, 100, 52, 92, '#ff7ad9', 'opacity=".22"') + p('M36 30h38L90 150H20z', '#5a2fb8') + p('M38 32h34L86 148H24z', '#7a45e0') + p('M30 148Q26 118 44 122 58 104 68 126 84 122 80 148z', '#ff5ab0') + o(48, 92, 11, 14, '#ff5ab0') + o(64, 68, 8, 10, '#ff8fd0') + o(52, 48, 5, 6, '#ff8fd0') + p('M42 40L32 136', null, '#fff', 4, 'opacity=".4"') +
      p('M38 32L44 10h22l6 22z', '#c9cfe0') + p('M20 148h70l-14 32 16 32H18l16-32z', '#c9cfe0') + p('M34 180h42l16 32H18z', '#99a2bd') + p('M28 154h12l6 24h-4z', '#fff', null, 0, 'opacity=".6"')],
    gnome: [140, 220, shade(140, 220, 50) + r(38, 196, 28, 18, '#5a3418', 7) + r(74, 196, 28, 18, '#5a3418', 7) + p('M34 128Q70 108 106 128L114 200H26z', '#3b72e0') + r(27, 172, 86, 12, '#5a3418') + r(61, 169, 18, 18, '#ffd23f', 3) + both(140, p('M36 132Q12 146 22 172', null, '#2f5fc2', 17) + o(23, 175, 10, 10, '#ffd9bd')) +
      o(70, 100, 32, 28, '#ffd9bd') + p('M34 100Q40 176 70 178 100 176 106 100 92 116 70 112 48 116 34 100z', '#fff') + p('M52 128q6 18 14 26M88 128q-6 18-14 26', null, '#d8dcec', 3) + o(70, 104, 11, 9, '#ff9d86') + eyes(70, 92, 15, 4) + p('M30 92Q44 60 78 4 100 62 110 92 70 76 30 92z', '#e2405a') + p('M30 92Q70 76 110 92L108 82Q70 66 34 82z', '#b8243f')],
    horse: [210, 190, shade(210, 190, 88) + p('M14 156Q104 206 196 156', null, '#8a5230', 11) + p('M62 116L50 170M80 124l-4 52M136 122l6 52M152 112l18 54', null, '#c98345', 13) + p('M48 78Q58 66 84 74H134L150 28Q158 14 172 22L198 46Q200 60 186 60L170 56 164 108Q152 130 104 130 52 130 46 104z', '#e0a25c') +
      p('M150 28Q126 48 134 82L148 74Q144 48 162 22z', '#7a4426') + p('M50 84Q22 82 22 122 38 120 40 104z', '#7a4426') + p('M160 22l2-16 12 14z', '#e0a25c') + eyes(174, 36, 0, 4) + o(190, 50, 2.5, 2, '#7a4426') + p('M78 70Q104 84 130 72L126 104Q104 112 82 104z', '#e2405a') + p('M82 104Q104 112 126 104', null, '#ffd23f', 5) + p('M196 54L150 66M166 56l6-34', null, '#3b72e0', 5)],
    robot: [150, 215, shade(150, 215, 54) + r(44, 176, 24, 32, '#8b95b4', 4) + r(82, 176, 24, 32, '#8b95b4', 4) + r(36, 198, 36, 12, '#5f6a8c', 5) + r(78, 198, 36, 12, '#5f6a8c', 5) + both(150, p('M32 116L14 138 20 160', null, '#8b95b4', 12) + p('M12 160q-4 14 6 16M28 160q4 12-4 16', null, '#e2405a', 6)) + r(28, 98, 94, 82, '#5cc8c0', 10) + r(28, 98, 94, 12, '#8fe6df', 6) +
      r(42, 118, 66, 38, '#2b2358', 6) + p('M48 140h12l7-14 10 24 8-10h16', null, '#8be06a', 4) + o(52, 168, 5, 5, '#ffd23f') + o(68, 168, 5, 5, '#e2405a') + r(82, 164, 26, 8, '#2f9a92', 4) + r(64, 86, 22, 14, '#8b95b4') + r(34, 30, 82, 58, '#5cc8c0', 12) + r(42, 40, 66, 26, '#fff6d0', 13) + eyes(75, 53, 16, 6) + p('M56 77h38M64 73v8M75 73v8M86 73v8', null, '#2b2358', 3) + p('M75 30V14', null, '#8b95b4', 5) + o(75, 10, 8, 8, '#ff5a5a', 'class="glow"') + both(150, r(24, 48, 11, 22, '#8b95b4', 4))],
    mushroom: [170, 200, shade(170, 200, 50) + o(85, 78, 82, 70, '#ffb08a', 'opacity=".25"') + p('M64 92Q70 150 52 190 85 202 118 190 100 150 106 92z', '#fff1dc') + p('M100 96Q96 150 112 191L118 190Q100 150 106 92z', '#e6cfae') + p('M46 96Q85 112 124 96L118 88H52z', '#ffdca8') + p('M8 90Q10 14 85 12T162 90Q120 106 85 102T8 90z', '#e8443f') + p('M8 90Q46 100 85 98T162 90Q120 106 85 102T8 90z', '#b8282c') +
      each([[84, 34, 15, 10], [42, 58, 13, 11], [126, 56, 13, 11], [84, 74, 12, 8], [24, 82, 7, 6], [146, 82, 7, 6]], function (a) { return o(a[0], a[1], a[2], a[3], '#fff6e6'); }) + eyes(85, 134, 9, 3.5) + p('M80 144q5 5 10 0', null, '#7a4426', 3) + r(78, 168, 14, 22, '#a5632f', 7) + o(88, 180, 1.8, 1.8, '#ffd23f')],
    chest: [200, 170, shade(200, 170, 88) + p('M20 70Q22 14 100 12T180 70z', '#6b3a1f') + p('M30 70Q34 26 100 24T170 70z', '#3b1d10') + each([[48, 74, 13], [72, 66, 15], [100, 60, 16], [128, 66, 15], [152, 74, 13], [86, 78, 12], [114, 78, 12]], function (a) { return o(a[0], a[1], a[2], a[2] * .8, '#f0b01f') + o(a[0], a[1] - 2, a[2] * .7, a[2] * .5, '#ffe27a'); }) + p('M60 52l9-11h14l9 11-16 16z', '#5cd8f0') + p('M60 52h32l-16 16z', '#2fa8cc') + p('M126 50l7-9h11l7 9-12 13z', '#ff6fa3') +
      r(14, 80, 172, 80, '#a5632f', 7) + p('M14 106h172M14 132h172', null, '#7a4426', 4) + r(28, 80, 16, 80, '#ffd23f') + r(156, 80, 16, 80, '#ffd23f') + r(10, 76, 180, 13, '#ffd23f', 4) + r(84, 84, 32, 38, '#f0b01f', 6) + o(100, 98, 6, 6, '#4a2412') + p('M100 100v12', null, '#4a2412', 5) + star(44, 26, 1, '#fff6d0') + star(168, 34, .8, '#fff6d0')],
    carousel: [190, 220, shade(190, 220, 86) + r(20, 186, 150, 24, '#e2405a', 8) + r(20, 186, 150, 8, '#ff8fa3', 4) + each([0, 1, 2, 3, 4], function (i) { return o(39 + i * 28, 202, 5, 5, '#ffe27a', 'class="glow"'); }) + o(95, 180, 78, 12, '#ffe3b8') + r(83, 62, 24, 116, '#fff3e0') + p('M83 74l24 18M83 100l24 18M83 126l24 18M83 152l24 18', null, '#ff8fb8', 6) + pony(42, 136, '#8fd3f0') + pony(148, 118, '#c9a6f5') + pony(95, 148, '#fff') +
      p('M95 10Q120 40 180 52V66H10V52Q70 40 95 10z', '#ffd23f') + p('M95 10Q84 38 62 47L64 66H36V49Q80 38 95 10zM95 10Q106 38 128 47L126 66H154V49Q110 38 95 10z', '#e2405a') + each([0, 1, 2, 3, 4, 5], function (i) { return o(24 + i * 28.4, 66, 14, 9, i % 2 ? '#e2405a' : '#fff3e0'); }) + p('M95 12V-4', null, '#8a5230', 4) + p('M95-6l22 7-22 7z', '#5cb8f0')],
    snowman: [170, 220, shade(170, 220, 62) + p('M40 116L8 92M18 100L10 78M130 116l32-24M152 100l8-22', null, '#7a4426', 6) + o(85, 168, 58, 46, '#f4faff') + o(85, 106, 43, 37, '#f4faff') + p('M132 142Q150 180 118 204 134 176 132 142z', '#cfe2f2') + o(85, 58, 32, 30, '#f4faff') + eyes(85, 52, 12, 4) + p('M85 60l30 7-30 5z', '#ff8a2a') + each([[70, 72], [77, 77], [86, 79], [95, 77]], function (a) { return o(a[0], a[1], 2.3, 2.3, '#2b2038'); }) +
      p('M56 82Q85 98 114 82L118 94Q85 112 52 94z', '#e2405a') + p('M104 94l14 38-16 4-10-36z', '#e2405a') + p('M112 124l-14 4', null, '#fff', 4) + each([112, 130, 160], function (y) { return o(80, y, 5, 5, '#2b2358'); }) + r(48, 28, 74, 9, '#2b2358', 4) + r(60, -6, 50, 38, '#2b2358', 5) + r(60, 18, 50, 9, '#ffd23f')],
    dolls: [210, 180, shade(210, 180, 92) + doll(52, 1.36, '#e2405a', '#ffb52e') + doll(122, 1.02, '#2fa8a0', '#ff8fb8') + doll(177, .72, '#7a53c4', '#8be06a')]
  };

  // [id, name, colour, ribbon, what is printed on it: (x, y, i)]
  var PAPERS = [
    ['stars', 'Stars', '#3b2f9a', '#ffd23f', function (x, y) { return star(x, y, .8, '#ffe27a'); }],
    ['hearts', 'Hearts', '#ffd0e0', '#e2405a', function (x, y) { return heart(x, y, .85, '#ff5a8f'); }],
    ['dots', 'Dots', '#2fa8a0', '#fff3e0', function (x, y, i) { return o(x, y, 6.5, 6.5, ['#ffe27a', '#fff', '#ff9dc2'][i % 3]); }],
    ['stripes', 'Stripes', '#fff3e0', '#2fa866', null],
    ['snow', 'Snowflakes', '#c8344a', '#fff', function (x, y) { return g('translate(' + x + ' ' + y + ')', p('M0-8V8M-7-4L7 4M-7 4L7-4', null, '#fff', 2.500)); }],
    ['leaves', 'Leaves', '#e8d3a8', '#c8574f', function (x, y, i) { return p('M-9 0Q0-9 9 0 0 9-9 0z', ['#5c9a78', '#8cb87a'][i % 2], null, 0, 'transform="translate(' + x + ' ' + y + ') rotate(' + (i * 50 - 40) + ')"'); }]
  ];
  var SAYS = [
    ['foryou', 'Just for you!'], ['surprise', 'Surprise!'], ['cozy', 'For your cozy cabin'], ['thought', 'This made me think of you'], ['thanks', 'Thanks for playing with me!'], ['hug', 'A hug in a box'],
    ['birthday', 'Happy birthday!'], ['congrats', 'Congratulations!'], ['best', 'You are the best!'], ['luck', 'Good luck this week!'], ['xmas', 'Merry Christmas!'], ['newyear', 'Happy New Year!']
  ];
  function find(list, id) { return list.filter(function (x) { return x[0] === id; })[0] || null; }
  function known(id) { return Object.prototype.hasOwnProperty.call(NAMES, id); }

  // A wrapped parcel, 120 x 130. A paper this page doesn't know gets the first one. The lid has a class of its own, so it can be lifted.
  function parcel(paper) {
    var a = find(PAPERS, paper) || PAPERS[0], print = a[4], at = [[22, 68], [40, 88], [22, 108], [82, 70], [100, 90], [82, 110]];
    var body = r(12, 52, 96, 72, a[2], 5) + (print ? each(at, function (q) { return print(q[0], q[1], at.indexOf(q)); }) : each([18, 38, 76, 96], function (x) { return r(x, 52, 9, 72, '#ff8a7a'); }));
    var top = r(6, 36, 108, 22, a[2], 5) + (print ? '' : each([18, 38, 76, 96], function (x) { return r(x, 36, 9, 22, '#ff8a7a'); })) + r(6, 53, 108, 5, 'rgba(20,8,40,.18)', 2) + r(51, 36, 18, 22, a[3]);
    var bow = p('M60 36Q30 34 28 18 32 4 48 14 58 22 60 36zM60 36Q90 34 92 18 88 4 72 14 62 22 60 36z', a[3], 'rgba(20,8,40,.22)', 2.500) + o(60, 33, 9, 8, a[3], 'stroke="rgba(20,8,40,.22)" stroke-width="2.5"');
    return o(60, 124, 54, 6, 'rgba(20,10,40,.28)') + body + r(51, 52, 18, 72, a[3]) + r(95, 58, 13, 66, 'rgba(20,8,40,.12)', 4) + '<g class="lid">' + top + bow + '</g>';
  }
  function svg(w, h, art) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + art + '</svg>'; }
  // One decoration on its own, w to h as wanted.
  function draw(id, wide) {
    var t = THINGS[id], h = t[1] + 16, w = Math.max(h * (wide || 1), t[0] + 16);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (t[0] - w) / 2 + ' -8 ' + w + ' ' + h + '" aria-hidden="true">' + t[2] + '</svg>';
  }
  function text(id) { var s = find(SAYS, id); return s ? s[1] : ''; }
  // For shared/room.js: [slot, id, name, what is needed, how many].
  var ITEMS = Object.keys(NAMES).map(function (id) { return ['thing', id, NAMES[id], 'gift_' + id, 1]; });
  // What the mailbox answered, made whole. An older mailbox answers nothing: null.
  function clean(j) {
    if (!j || !Array.isArray(j.got) || !Array.isArray(j.friends)) return null;
    return { left: Math.max(0, Math.floor(j.left) || 0), need: j.need > 0 ? j.need : 3, today: Math.max(0, Math.floor(j.today) || 0),
      got: j.got.filter(function (x) { return x && x.id && (!x.open || known(x.thing)); }), friends: j.friends.filter(function (f) { return f && f.code && f.who; }) };
  }
  // The facts that open them in the room: { gift_teddy: 1 }.
  function facts(got) { var out = {}; got.forEach(function (x) { if (x.open) out['gift_' + x.thing] = 1; }); return out; }

  var api = { NAMES: NAMES, THINGS: THINGS, PAPERS: PAPERS.map(function (a) { return { id: a[0], name: a[1] }; }), SAYS: SAYS, ITEMS: ITEMS, parcel: parcel, draw: draw, svg: svg, text: text, clean: clean, facts: facts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Presents = api;
})(typeof self !== 'undefined' ? self : this);
