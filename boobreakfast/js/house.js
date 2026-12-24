/* Boo & Breakfast: the house, cut open like a doll's house. Five rooms with six things each; night n brings back
 * thing n. A room is drawn 168 x 122 with its floor at the bottom, the whole house 360 x 430. */
(function (root) {
  'use strict';
  var T = root.Things, P = T.P, R = T.R, O = T.O, lin = T.lin, glow = T.glow, both = T.both, K = root.PlayKit;
  var RW = 168, RH = 122;
  function thing(c, a, b, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); T.list[a][b](c); c.restore(); }
  function at(c, x, y, k, f) { c.save(); c.translate(x, y); c.scale(k, k); f(c); c.restore(); }
  function frame(c, x, y, w, h, f) { R(c, x - 4, y - 4, w + 8, h + 8, 3, '#a8691c'); R(c, x - 2, y - 2, w + 4, h + 4, 2, '#ffcf4a'); c.save(); K.box(c, x, y, w, h, 1); c.clip(); f(c); c.restore(); }
  function night(c, x, y, w, h) { c.fillStyle = lin(c, y, y + h, '#1c2458', '#5a4a9c'); c.fillRect(x, y, w, h); K.disc(c, x + w * 0.66, y + h * 0.34, h * 0.17, '#fff2c0'); K.disc(c, x + w * 0.58, y + h * 0.3, h * 0.15, '#262c66'); [[0.2, 0.2], [0.3, 0.6], [0.85, 0.7]].forEach(function (s) { K.disc(c, x + w * s[0], y + h * s[1], 1.1, '#fff'); }); }
  function rug(c, a, b, d) { O(c, 84, 114, 52, 8, a); O(c, 84, 114, 42, 6, b); O(c, 84, 114, 28, 3.6, d); }

  var ROOMS = [
    { name: 'hall', things: [
      ['a round rug', function (c) { rug(c, '#a81f3c', '#ffcf4a', '#e2445c'); }],
      ['a front door that creaks', function (c) { R(c, 10, 38, 42, 80, 20, '#4a2614'); R(c, 14, 42, 34, 76, 17, '#9c4a2a'); R(c, 18, 78, 11, 34, 3, '#7a3519'); R(c, 33, 78, 11, 34, 3, '#7a3519'); K.disc(c, 31, 60, 9, '#ffe28a'); P(c, 'M31 51 V69 M22 60 H40', null, '#4a2614', 2); K.disc(c, 43, 86, 2.6, '#ffcf4a'); }],
      ['a portrait that looks back', function (c) { frame(c, 66, 52, 28, 34, function () { c.fillStyle = '#5b7f6a'; c.fillRect(60, 48, 50, 50); at(c, 80, 76, 0.36, T.guests[0]); }); }],
      ['a coat stand', function (c) { P(c, 'M118 118 L118 54 M108 118 L118 108 L128 118 M108 62 L118 68 L128 62', null, '#7a4a22', 4); P(c, 'M108 62 C100 80 104 92 106 98 L122 98 C122 84 118 74 118 66Z', '#3a6ea8'); O(c, 118, 52, 11, 3, '#2b1f3d'); R(c, 111, 40, 14, 12, 3, '#2b1f3d'); }],
      ['a grandfather clock', function (c) { R(c, 136, 40, 24, 78, 5, '#6e3b1d'); P(c, 'M133 42 Q148 24 163 42Z', '#8c4c22'); K.disc(c, 148, 54, 9.5, '#fff5dc'); P(c, 'M148 54 V48 M148 54 L152 56', null, T.INK, 1.8); R(c, 141, 68, 14, 40, 3, '#3a1a10'); P(c, 'M148 68 L145 94', null, '#ffcf4a', 2); K.disc(c, 145, 96, 5, '#ffcf4a'); }],
      ['the big chandelier', function (c) { glow(c, 84, 24, 60, '255,210,120', 0.4); thing(c, 1, 4, 84, 20, 0.5); }]
    ] },
    { name: 'kitchen', things: [
      ['a stove that bubbles', function (c) { R(c, 8, 74, 50, 44, 4, '#3c4668'); R(c, 13, 84, 40, 28, 4, '#1f2744'); glow(c, 33, 100, 20, '255,140,50', 0.9); P(c, 'M22 110 q4 -16 11 -5 q5 -14 12 5Z', '#ff9d2e'); R(c, 5, 70, 56, 6, 2, '#5d668c'); thing(c, 3, 3, 33, 54, 0.42); }],
      ['a shelf of plates', function (c) { R(c, 66, 52, 60, 4, 1, '#7a4a22'); [72, 86, 100, 114].forEach(function (x, i) { K.disc(c, x + 2, 43, 8.5, ['#fff', '#7fe0dd', '#fff', '#f2a0b8'][i]); K.disc(c, x + 2, 43, 5, ['#d9e2f5', '#c9f5f2', '#d9e2f5', '#ffe0ea'][i]); }); }],
      ['a table with a cake', function (c) { R(c, 72, 88, 50, 6, 2, '#b56a35'); R(c, 76, 94, 5, 24, 1, '#8c4c22'); R(c, 113, 94, 5, 24, 1, '#8c4c22'); thing(c, 0, 4, 97, 72, 0.4); }],
      ['a fridge with teeth', function (c) { at(c, 146, 87, 0.7, function () { T.pantry(c); }); }],
      ['copper pans', function (c) { P(c, 'M12 16 H76', null, '#c9d2ea', 2.5); [20, 40, 62].forEach(function (x, i) { P(c, 'M' + x + ' 16 V28', null, '#8c4c22', 3); K.disc(c, x, 35, 9 - i, '#d9803c'); K.disc(c, x - 1, 34, 6 - i, '#f0a566'); }); }],
      ['a window with a moon', function (c) { frame(c, 136, 14, 26, 32, function () { night(c, 136, 14, 26, 32); }); P(c, 'M149 14 V46 M136 30 H162', null, '#ffcf4a', 2); }]
    ] },
    { name: 'library', things: [
      ['a wall of books', function (c) { R(c, 6, 22, 48, 96, 3, '#5b2f18'); [28, 51, 74, 97].forEach(function (y, r) { c.fillStyle = '#2f170b'; c.fillRect(10, y, 40, 19); for (var i = 0; i < 6; i++) { var h = 13 + (i * 5 + r * 3) % 6; c.fillStyle = ['#e2445c', '#3fb6b0', '#ffcf4a', '#8f6be0', '#5cb85a', '#f28a3c'][(i * 5 + r) % 6]; c.fillRect(11 + i * 6.4, y + 19 - h, 5.2, h); } }); }],
      ['an armchair', function (c) { R(c, 62, 70, 38, 42, 12, '#1f7a6d'); R(c, 56, 86, 14, 28, 6, '#2fa08f'); R(c, 92, 86, 14, 28, 6, '#2fa08f'); R(c, 66, 92, 30, 14, 5, '#3fc0ac'); R(c, 60, 112, 5, 6, 1, '#4a2614'); R(c, 97, 112, 5, 6, 1, '#4a2614'); }],
      ['a fire in the fireplace', function (c) { R(c, 112, 60, 50, 58, 3, '#8d8aa8'); R(c, 107, 54, 60, 8, 2, '#5b2f18'); P(c, 'M120 118 V88 Q137 66 154 88 V118Z', '#1c1430'); glow(c, 137, 100, 32, '255,140,50', 0.85); P(c, 'M124 116 q3 -24 12 -11 q5 -22 10 2 q6 -6 5 9Z', '#ff9d2e'); P(c, 'M131 116 q4 -14 8 -4 q4 -6 5 4Z', '#ffe28a'); }],
      ['a globe', function (c) { P(c, 'M106 24 a13 13 0 1 0 3 16', null, '#ffcf4a', 2.5); K.disc(c, 98, 34, 10.5, '#4fa8dc'); P(c, 'M92 28 q6 -5 9 0 q-2 6 -7 5Z M97 38 q7 -4 9 1 q-4 5 -8 3Z', '#6fcb68'); P(c, 'M98 46 V51 M90 52 H106', null, '#c98f24', 3.4); P(c, 'M62 55 H106', null, '#5b2f18', 4); }],
      ['a candelabra', function (c) { thing(c, 1, 3, 137, 38, 0.38); }],
      ['a crystal ball', function (c) { thing(c, 3, 4, 74, 39, 0.33); }]
    ] },
    { name: 'bedroom', things: [
      ['a four-poster bed', function (c) { thing(c, 2, 4, 58, 84, 0.86); }],
      ['a window with curtains', function (c) { frame(c, 40, 14, 36, 30, function () { night(c, 40, 14, 36, 30); }); P(c, 'M34 10 H82 M36 10 Q48 26 36 48 M80 10 Q68 26 80 48', null, '#8f6be0', 5); }],
      ['a lamp on a stool', function (c) { glow(c, 112, 72, 30, '255,190,90', 0.5); R(c, 101, 92, 22, 5, 2, '#b56a35'); P(c, 'M105 97 L102 118 M119 97 L122 118', null, '#8c4c22', 3); thing(c, 1, 2, 112, 74, 0.42); }],
      ['a soft rug', function (c) { rug(c, '#3f6fb8', '#bcd8ff', '#7fa8e8'); }],
      ['a wardrobe', function (c) { R(c, 130, 36, 34, 82, 4, '#6a3f8a'); R(c, 133, 42, 13, 68, 2, '#8f5fb0'); R(c, 148, 42, 13, 68, 2, '#8f5fb0'); K.disc(c, 144, 78, 1.8, '#ffcf4a'); K.disc(c, 150, 78, 1.8, '#ffcf4a'); both(function (s) { O(c, 147 + s * 6, 56, 3, 4, '#ffe28a'); K.disc(c, 147 + s * 6, 57, 1.5, T.INK); }); }],
      ['sleepy bats', function (c) { [[96, 8], [112, 14], [126, 7]].forEach(function (b) { P(c, 'M' + b[0] + ' 0 V' + b[1], null, '#cfc4ea', 1); at(c, b[0], b[1] + 6, 0.5, function () { P(c, 'M0 -8 C-14 -12 -18 4 -14 12 L-8 6 L0 14 L8 6 L14 12 C18 4 14 -12 0 -8Z', '#3a2f58'); T.face(c, 0, -1, 0.5); }); }); }]
    ] },
    { name: 'attic', things: [
      ['a hungry trunk', function (c) { at(c, 34, 95, 0.52, function () { T.trunk(c); }); }],
      ['a round window', function (c) { K.disc(c, 84, 36, 17, '#ffcf4a'); c.save(); c.beginPath(); c.arc(84, 36, 14, 0, 7); c.clip(); night(c, 70, 22, 28, 28); c.restore(); P(c, 'M84 22 V50 M70 36 H98', null, '#ffcf4a', 2); }],
      ['a telescope', function (c) { P(c, 'M116 88 L106 118 M116 88 L126 118 M116 88 V118', null, '#8c4c22', 3); c.save(); c.translate(116, 82); c.rotate(-0.6); R(c, -20, -6, 32, 12, 3, '#3a6ea8'); R(c, 10, -8, 14, 16, 3, '#ffcf4a'); R(c, -26, -4, 8, 8, 2, '#c98f24'); c.restore(); }],
      ['a pipe organ', function (c) { [0, 1, 2, 3, 4].forEach(function (i) { var h = [28, 38, 46, 38, 28][i]; R(c, 62 + i * 8, 96 - h, 7, h, 3, lin(c, 50, 96, '#ffe28a', '#c98f24')); }); R(c, 58, 90, 48, 28, 3, '#7a3519'); R(c, 62, 96, 40, 6, 1, '#fff'); P(c, 'M68 96 v4 M74 96 v4 M80 96 v4 M86 96 v4 M92 96 v4', null, T.INK, 2); }],
      ['fairy lights', function (c) { P(c, 'M40 66 Q62 58 66 34 M102 34 Q108 58 130 66', null, '#cfc4ea', 1.5); [[46, 63], [57, 54], [64, 42], [104, 42], [111, 54], [122, 63]].forEach(function (p, i) { glow(c, p[0], p[1], 9, ['255,207,74', '242,99,143', '127,224,221'][i % 3], 0.8); K.disc(c, p[0], p[1], 3, ['#ffcf4a', '#f2638f', '#7fe0dd'][i % 3]); }); }],
      ['a bed for the cat', function (c) { O(c, 146, 113, 19, 6, '#a81f3c'); at(c, 146, 102, 0.36, T.cat); }]
    ] }
  ];
  var PAPERS = [['#6b4fa3', '#7d60b8'], ['#2f7f8f', '#3b93a3'], ['#a8486a', '#ba5a7c'], ['#4d7a4a', '#5c8c58']];
  // where each room sits: left, top. The attic is a triangle.
  var PLACE = [[186, 296], [8, 296], [8, 168], [186, 168], [97, 40]];

  function wall(c, i, paper, w, h) {
    var p = PAPERS[paper % PAPERS.length]; c.fillStyle = p[0]; c.fillRect(0, 0, w, h); c.fillStyle = p[1];
    var k = (i + paper) % 3, x, y;
    if (k === 0) for (x = 0; x < w; x += 16) c.fillRect(x, 0, 8, h);
    if (k === 1) for (y = 6; y < h; y += 14) for (x = (y / 14 | 0) % 2 * 8; x < w + 8; x += 16) P(c, 'M' + x + ' ' + (y - 5) + ' l4 5 l-4 5 l-4 -5Z', p[1]);
    if (k === 2) for (y = 8; y < h; y += 16) for (x = 6 + (y / 16 | 0) % 2 * 9; x < w + 8; x += 18) { K.disc(c, x, y, 2.6, p[1]); K.disc(c, x - 3, y + 3, 1.8, p[1]); K.disc(c, x + 3, y + 3, 1.8, p[1]); }
    c.fillStyle = 'rgba(30,10,40,.35)'; c.fillRect(0, h - 28, w, 20); c.fillStyle = '#8c5a34'; c.fillRect(0, h - 10, w, 10); c.fillStyle = '#a36d42'; c.fillRect(0, h - 10, w, 3);
  }
  function web(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, 1); P(c, 'M0 0 L34 6 M0 0 L26 24 M0 0 L6 34 M14 2 Q12 10 10 9 Q5 13 2 14 M26 4 Q22 16 19 17 Q11 24 4 25', null, 'rgba(220,215,255,.45)', 1.4); c.restore(); }
  // has(n): is thing n back? skip: leave one out (it is being popped in)
  function room(c, i, has, paper, skip) {
    var any = false, r = ROOMS[i], j;
    for (j = 0; j < 6; j++) if (has(i * 6 + j + 1) && i * 6 + j + 1 !== skip) any = true;
    c.save(); c.beginPath(); c.rect(0, 0, RW, RH); if (i === 4) { c.restore(); c.save(); var clip = new Path2D('M84 -26 L190 122 L-22 122Z'); c.clip(clip); c.translate(-22, -42); wall(c, i, paper, RW + 44, RH + 42); c.translate(22, 42); } else { c.clip(); wall(c, i, paper, RW, RH); }
    if (any) { glow(c, 84, 40, 100, '255,214,140', 0.3); for (j = 0; j < 6; j++) if (i === 0 && j === 0) r.things[0][1] && has(1) && skip !== 1 && r.things[0][1](c); else if (has(i * 6 + j + 1) && i * 6 + j + 1 !== skip) r.things[j][1](c); }
    else { c.fillStyle = 'rgba(16,10,40,.8)'; c.fillRect(-30, -30, 240, 160); if (i !== 4) { web(c, 0, 0, 1); web(c, RW, 0, -1); } both(function (s) { O(c, 84 + s * 8, 66, 4, 5.4, 'rgba(255,226,138,.75)'); }); }
    c.restore();
  }
  function house(c, has, papers) {
    // the ground, a path, stones
    P(c, 'M150 440 Q200 424 250 424 L300 424 Q300 436 330 446 L130 446Z', '#6a5a86');
    R(c, 270, 8, 30, 60, 3, '#6d3a4a'); R(c, 265, 2, 40, 10, 3, '#8f4c5e');
    R(c, -2, 160, 364, 266, 4, '#4a2c4f'); R(c, 2, 164, 356, 258, 3, '#7a4668');
    P(c, 'M181 -30 L-24 170 L386 170Z', '#38234d'); P(c, 'M181 -14 L0 162 L362 162Z', '#5b3a78');
    for (var y = 20; y < 160; y += 14) { var half = (y + 14) * 1.028; for (var x = 181 - half; x < 181 + half - 6; x += 15) { if (Math.abs(x + 7 - 181) > (y - 8) * 0.72) P(c, 'M' + x + ' ' + y + ' h13 v6 q-6.5 7 -13 0Z', (x + y | 0) % 2 ? '#6d4790' : '#64408a'); } }
    PLACE.forEach(function (p, i) { c.save(); c.translate(p[0], p[1]); if (i === 4) P(c, 'M84 -34 L198 126 L-30 126Z', '#38234d'); else R(c, -4, -4, RW + 8, RH + 8, 3, '#38234d'); room(c, i, has, papers[i] || 0); c.restore(); });
    R(c, -8, 420, 376, 10, 3, '#38234d');
    P(c, 'M181 -30 V-52', null, '#ffcf4a', 3); at(c, 181, -58, 0.3, function () { P(c, 'M0 -8 C-20 -30 -40 0 -44 14 L-26 6 L-14 18 L0 8 L14 18 L26 6 L44 14 C40 0 20 -30 0 -8Z', '#ffcf4a'); });
  }
  // A picture of one room for the result card.
  function card(i, has, paper) { var cv = document.createElement('canvas'), k = 3; cv.width = RW * k; cv.height = RH * k; cv.style.width = '230px'; var c = cv.getContext('2d'); c.scale(k, k); if (i === 4) { c.fillStyle = '#38234d'; c.fillRect(0, 0, RW, RH); } room(c, i, has, paper || 0); return cv; }

  root.House = { rooms: ROOMS, place: PLACE, RW: RW, RH: RH, papers: PAPERS.length, draw: house, room: room, card: card,
    what: function (n) { return ROOMS[Math.floor((n - 1) / 6)].things[(n - 1) % 6][0]; }, where: function (n) { return ROOMS[Math.floor((n - 1) / 6)].name; } };
})(window);
