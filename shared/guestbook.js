/* 📖 The guest book in a player's room (cabin.html): the ready-made greetings, the stamps and how they are drawn.
 *
 * Kalle, 27 Dec 2026: friends who visit leave a greeting. Never free text, because children play here too.
 * The mailbox (GET and POST /book) only keeps the ids below, one greeting a day per guest and room. An id that is not
 * here is not shown, so a new greeting or stamp needs no change there: 2 to 12 small letters, and never reuse an old one.
 * A stamp can also be a creature of the week, by its Monday. No DOM here. */
(function (root) {
  'use strict';
  // [id, text, only when the garden is open]
  var SAYS = [
    ['cozy', 'What a cozy cabin!'], ['creatures', 'Your creatures are so cute!'], ['trophies', 'Wow, so many trophies!'], ['garden', 'I love your garden!', 1],
    ['taste', 'You have great taste!'], ['visitme', 'Come and visit me too!'], ['movein', 'Can I move in?'], ['hello', 'Hello! I was here'],
    ['thanks', 'Thanks for having me!'], ['chase', "I'm coming for your high score!"], ['luck', 'Good luck this week!'], ['well', 'Well played!'],
    ['stay', 'I could stay here all day'], ['dreams', 'Sweet dreams!'], ['snack', 'Next time I bring snacks!'], ['best', 'Best cabin in the arcade!']
  ];
  function o(x, y, a, b, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function r(x, y, w, h, fill, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + fill + '"/>'; }
  function p(d, fill, stroke, w) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + '/>'; }
  function turn(n, f) { var s = ''; for (var i = 0; i < n; i++) s += '<g transform="rotate(' + i * 360 / n + ' 50 50)">' + f(i) + '</g>'; return s; }
  // 100 x 100: [colour behind, drawing]
  var STAMPS = {
    heart: ['#ffd9e6', p('M50 82C14 56 16 26 36 24 46 23 50 34 50 36 50 34 54 23 64 24 84 26 86 56 50 82z', '#f0436f') + o(35, 38, 6, 8, '#fff', 'opacity=".6" transform="rotate(25 35 38)"')],
    star: ['#dfe6ff', p('M50 14 60 38 86 40 66 57 73 83 50 69 27 83 34 57 14 40 40 38z', '#ffcf33', '#e09a00', 4) + o(43, 52, 3, 5, '#5a3a00') + o(57, 52, 3, 5, '#5a3a00') + p('M43 61q7 6 14 0', null, '#5a3a00', 3)],
    flower: ['#dff5e4', turn(6, function () { return o(50, 27, 13, 17, '#ff8fc0'); }) + o(50, 50, 13, 13, '#ffd23f')],
    paw: ['#ffeccf', o(50, 64, 21, 17, '#a5632f') + o(24, 46, 9, 12, '#a5632f') + o(41, 30, 9, 12, '#a5632f') + o(60, 30, 9, 12, '#a5632f') + o(77, 46, 9, 12, '#a5632f')],
    moon: ['#2b2f78', p('M60 16a36 36 0 1 0 22 50A30 30 0 0 1 60 16z', '#ffe9a0') + o(74, 30, 3, 3, '#fff') + o(84, 46, 2, 2, '#fff') + o(24, 20, 2, 2, '#fff')],
    sun: ['#cfeeff', turn(8, function () { return p('M50 8l7 14H43z', '#ffb52e'); }) + o(50, 50, 24, 24, '#ffd23f') + o(42, 47, 3, 4, '#7a4a00') + o(58, 47, 3, 4, '#7a4a00') + p('M41 56q9 9 18 0', null, '#7a4a00', 3)],
    cupcake: ['#f1e2ff', p('M28 54H72L65 86H35z', '#5cb8e8') + p('M40 56l3 28M50 56v28M60 56l-3 28', null, '#fff', 3) + p('M24 56q-4-14 10-17 2-14 16-16 14 2 16 16 14 3 10 17z', '#ff9dc2') + o(50, 20, 7, 7, '#e2405a') + r(36, 42, 6, 3, '#ffd23f', 1) + r(56, 38, 6, 3, '#8be06a', 1) + r(48, 47, 6, 3, '#fff', 1)],
    rainbow: ['#e6f6ff', p('M16 70a34 34 0 0 1 68 0', null, '#f0436f', 8) + p('M24 70a26 26 0 0 1 52 0', null, '#ffb52e', 8) + p('M32 70a18 18 0 0 1 36 0', null, '#5cc86a', 8) + p('M40 70a10 10 0 0 1 20 0', null, '#4c8df0', 8) + o(20, 74, 13, 9, '#fff') + o(80, 74, 13, 9, '#fff')]
  };
  function svg(w, h, art) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + art + '</svg>'; }
  var made = 0;
  function isPet(id) { return /^\d{4}-\d\d-\d\d$/.test(id); }
  // creature(week): its drawing, 128 x 126 (shared/creatures.js). '' for a stamp that is not known.
  function stamp(id, creature) {
    var own = Object.prototype.hasOwnProperty.call(STAMPS, id) && STAMPS[id], pic = own ? own[1] : isPet(id) && creature ? creature(id) : '', holes = '';
    if (!pic) return '';
    for (var i = 0; i < 9; i++) { var at = 8 + i * 13; holes += o(at, 0, 4, 4, '#000') + o(at, 120, 4, 4, '#000') + o(0, at, 4, 4, '#000') + o(120, at, 4, 4, '#000'); }
    // The edge of a stamp: small bites, cut with a mask of its own: one shared by all is lost when the first stamp is hidden.
    return svg(120, 120, '<mask id="gb-' + ++made + '"><rect width="120" height="120" fill="#fff"/>' + holes + '</mask><g mask="url(#gb-' + made + ')">' + r(0, 0, 120, 120, '#fff') + r(10, 10, 100, 100, own ? own[0] : '#fff3c4', 4) + '</g>' +
      (own ? '<g transform="translate(10 10)">' + pic + '</g>' : pic.replace('<svg', '<svg x="17" y="18" width="86" height="85"')));
  }
  function text(id) { var s = SAYS.filter(function (x) { return x[0] === id; })[0]; return s ? s[1] : ''; }
  function says(garden) { return SAYS.filter(function (x) { return garden || !x[2]; }).map(function (x) { return { id: x[0], text: x[1] }; }); }
  // What the mailbox answered, without what this page doesn't know.
  function clean(book, creature) { return (Array.isArray(book) ? book : []).filter(function (g) { return g && text(g.say) && stamp(g.stamp, creature); }); }

  // The book on its stand, 130 x 210. n: greetings in it.
  function stand(n) {
    return o(65, 202, 52, 8, 'rgba(30,10,40,.3)') + p('M26 200Q65 176 104 200z', '#7a4426') + r(57, 92, 16, 100, '#a4633b', 4) + r(57, 92, 5, 100, '#c98345', 3) + p('M12 92 118 92 108 106H22z', '#7a4426') +
      p('M6 86 14 30Q42 20 65 32 88 20 116 30L124 86Q90 76 65 90 40 76 6 86z', '#c42c5a') + p('M12 80 19 26Q44 16 65 28 86 16 111 26L118 80Q88 70 65 84 42 70 12 80z', '#fffaf0', '#e6d3b0', 2) + p('M65 28V84', null, '#d9c49c', 3) +
      (n ? p('M27 40q14-5 28 0M25 50q15-5 30 0M24 60q14-5 24-2', null, '#8f7bd0', 3) : '') + (n > 1 ? p('M75 40q14-5 28 0M75 50q15-5 30 0', null, '#d06a9c', 3) + p('M88 70c-7-5-6-11-2-11 2 0 2 2 2 2s0-2 2-2c4 0 5 6-2 11z', '#f0436f') : '') +
      p('M96 74 122 22', null, '#ffb52e', 5) + p('M120 26Q118 4 132 0 136 14 124 28z', '#5cc8e8');
  }

  var api = { SAYS: SAYS, STAMPS: Object.keys(STAMPS), text: text, says: says, stamp: stamp, clean: clean, stand: stand, svg: svg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GuestBook = api;
})(typeof self !== 'undefined' ? self : this);
