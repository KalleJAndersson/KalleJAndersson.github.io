/* 📜 The Book of Points, the strategy book that is hidden in the player's own room (cabin.html): what every page says, and how it
 * is drawn. A mouse keeps it in its hole in the wall.
 *
 * Kalle, 27 Dec 2026: it tells how the points work and every way to get more of them, a little mysteriously, and
 * EVERY NEW WAY TO GET POINTS GETS A PAGE HERE. A new page is one entry in PAGES (and a drawing in ART); the list of contents,
 * the page numbers and the red dot at the mouse hole follow by themselves. Changed points are changed here too. The rules are
 * in the mailbox (vp worker/guest-mailbox.js) and js/store.js; a test fails when one of its kinds of points has no page.
 *
 * The verse may be a riddle, but the lines under it say plainly what to do. Only the page "nap" is a riddle all through:
 * Kalle, 28 Dec 2026: the points from the arcade cat, "not too obvious". Don't explain it here: only Grandma does, upstairs in the cabin (shared/granny.js).
 * Never tell what is behind the secret door.
 * A page: { id, title, verse, lines, earns: the part of me.earned from GET /ranking, prizes: [[what, points]] }
 * No DOM here. */
(function (root) {
  'use strict';
  var T = typeof module !== 'undefined' && module.exports ? require('./trophies.js') : root.Trophies;
  var PAGES = [
    { id: 'boards', earns: 'games', title: 'The long ladders', verse: 'Every game hides a ladder. Even its lowest step is made of gold.',
      lines: ['Your best score in a game puts you on its world leaderboard. Even last place gives 1 point.', 'So the easiest points of all wait in a game you have never tried.', 'First place gives the most, and the places between share the rest evenly.'],
      table: [5, 20, 100, 1000] },
    { id: 'middle', title: 'The secret of the middle', verse: 'One crown shines. Many small lamps light up a whole street.',
      lines: ['You don\u2019t have to win. Place 10 of 20 gives ' + T.boardPoints(10, 20) + ' points, and first place gives ' + T.boardPoints(1, 20) + '.', 'Being fairly good at many games beats being the best at one.', 'Go back to games where you are far down. A few places up is often one good round away.'] },
    { id: 'tide', title: 'The tide', verse: 'What the sea gives, the sea may borrow.',
      lines: ['When others climb past you in a game, you lose some of its points. Beat your best score to take them back.', 'Points from challenges, badges, medals, trophies, cups and battles never sink.', 'What you have unlocked stays yours, even when your points go down.'] },
    { id: 'daily', earns: 'challenges', title: 'Six lanterns', verse: 'Each morning six lanterns are lit. By midnight they are gone.',
      lines: ['Finish one of today\u2019s challenges in the arcade and get a point. Each of the six counts once a day.', 'Is a game you like not among the six? Finish its daily challenge two days in a row, and it gives a point from the second day on, for as long as you keep going.'],
      prizes: [['Each challenge', 1], ['All six', 6]] },
    { id: 'creature', title: 'The fifth footprint', verse: 'It follows those who come back. Count the footprints: at the fifth it moves in.',
      lines: ['Finish 5 daily challenges between Monday and Sunday, and the creature of the week is yours.', 'The challenges give their own points as well.', 'A new creature comes every Monday. The old one never returns.'],
      prizes: [['The creature', 1]] },
    { id: 'badges', earns: 'badges', title: 'The hidden suns', verse: 'They hide in every game, and some hide between the games.',
      lines: ['Every new badge gives a point, and there are {badges} of them.', 'Many games give their first badges in the very first rounds.', 'The arcade has badges of its own, such as for playing 10 different games in a day. You see them all on the trophy shelf.'],
      prizes: [['Each badge', 1]] },
    { id: 'medals', title: 'Bronze, silver, gold', verse: 'Three metals sleep in every kind of game. Wake them in order.',
      lines: ['Each category has three medals, such as Puzzle or Racing.', 'Bronze: play a quarter of its games.', 'Silver: do well in a quarter of them. Gold: do well in half.', 'To do well is to win a badge, or to reach the upper half of the leaderboard.'],
      prizes: [['Bronze', 1], ['Silver', 2], ['Gold', 3]] },
    { id: 'cup', earns: 'cups', title: 'The cup of seven days', verse: 'One game. One week. The same round for all. Sunday night the cup is lifted.',
      lines: ['Play the weekly cup before Sunday is over. The three best get points when the week ends.', 'You can try as many times as you like, and your best round counts.'],
      prizes: [['First', 10], ['Second', 5], ['Third', 3]] },
    { id: 'month', earns: 'monthly', title: 'The falling star', verse: 'When the moon has gone its round, every name is washed away. Three stars fall to those who stood highest.',
      lines: ['The monthly list counts only what you play this month. On the 1st everyone starts from zero, the best players too.', 'It counts like the long ladders: a place in every game, and the more games the better.', 'So play your old games again. A score from last month does not help you now.', 'The three best win a trophy. It lands on your shelf on the 2nd and gives a point.'],
      prizes: [['Each trophy', 1]] },
    { id: 'hill', earns: 'hill', title: 'The hill', verse: 'Many climb. Three stand. One is king.',
      lines: ['Reach the podium in King of the Hill, in a match with at least 4 real players.', 'Three of them must have played in the arcade before, so bring your friends.', 'You can get points for 3 podiums a day.'],
      prizes: [['First', 3], ['Second', 2], ['Third', 1]] },
    { id: 'peak', earns: 'peak', title: 'The lonely flag', verse: 'One flag, one keeper. It grows heavier with gold for every night it is left in peace.',
      lines: ['Hold the hill stands on the arcade page. The best score on the leaderboard holds it, until someone beats that score.', 'Every whole day you hold it gives a point, and the seventh gives four.', 'You keep your points when someone takes it. Take it back, and the days start again.', 'Every Monday, one minute past midnight, another game gets the hill. A good old score there can hold it from the start.', 'It is not King of the Hill. That is a match, with a page of its own.'],
      prizes: [['One day', 1], ['Three days', 3], ['All seven days', 10]] },
    { id: 'squads', earns: 'squads', title: 'Two banners', verse: 'Alone you count seconds. Together you count victories.',
      lines: ['Win a squad battle, and everyone in your team gets points: one for each player and hour.', 'So 8 players in a 2 hour battle give 16 points each. A draw gives half.', 'The same two squads get points once a day, so look for new opponents.', 'It takes 50 points to create a squad. Joining one is free.'] },
    { id: 'veil', earns: 'pictures', title: 'The veiled picture', verse: 'Hundreds of tiles, and no hand can lift them all. Leave one behind, and everyone goes home with nothing.',
      lines: ['Every Monday a new secret picture hangs in the arcade, covered with tiles. All players uncover it together before Sunday is over.', 'Finish a round in any game to uncover a piece. The three games shown below the picture give 3 pieces a round.', 'In the few games that hardly ever end, five minutes of play uncover a piece. You can uncover 30 pieces a day.', 'If every tile falls in time, everyone who helped gets the picture as a poster for their room. Those who uncovered at least 10 pieces get points too.', 'If a single tile is left, there are no points and no poster. So bring your friends.', 'The rounds you play for it count on the leaderboards as usual.'],
      prizes: [['10 pieces of a finished picture', 3], ['An unfinished picture', 0]] },
    { id: 'nap', earns: 'cat', title: 'The warm roof', verse: 'I own many roofs and pay for none. Each night I choose another. Who am I?',
      lines: ['I give no reasons and I leave no note. But where I dream, the roof is warm.', 'Knock on that door and climb higher than you ever have there. I will not lift my head, yet you will leave five richer. Whoever already stands at the very top need only knock.', 'Once between two midnights. Then I have already forgotten you.'] },
    { id: 'own', title: 'The house of friends', verse: 'Crowns are won under your own roof. They weigh nothing outside.',
      lines: ['Winning against your friends in your own arcade gives no extra points. The league there is for honour, and for a trophy in your cabin.', 'But every score you set there counts on the game\u2019s world leaderboard as usual, and that is where the points are.', 'Opening your own arcade gives a badge, once.'],
      prizes: [['Winning the league', 0], ['Opening your own arcade', 1]] },
    { id: 'party', title: 'The long table', verse: 'Come for the laughter. The purse stays empty.',
      lines: ['Party games played with your friends give no points, however many rounds you win.', 'Most of them can be played alone too. Then your score counts on the world leaderboard as usual.', 'King of the Hill and squad battles are no party games. They do give points, and have pages of their own.'],
      prizes: [['Winning a party round', 0]] },
    { id: 'glitter', title: 'All that glitters', verse: 'Fine to look at. Light as air.',
      lines: ['Titles, world records and personal records give no points of their own.', 'But a new personal record can lift you on the leaderboard, and there the points are waiting.'] },
    { id: 'evening', title: 'The perfect evening', verse: 'Written in the margin, in someone else\u2019s hand:',
      lines: ['First the six lanterns.', 'Then a game I have never tried.', 'Then an old game where I was far down.', 'Then one round in the cup.', 'And last of all a badge that was nearly mine.'], list: true },
    { id: 'door', title: 'The door', torn: true, verse: 'One door in this cabin can count. It counts your points, night after night, and when it has counted enough it will', lines: ['The rest of the page is torn out.'] }
  ];

  function o(x, y, a, b, f) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + (b || a) + '" ' + (f || '') + '/>'; }
  function p(d, f) { return '<path d="' + d + '" ' + (f || '') + '/>'; }
  function svg(w, h, art) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + art + '</svg>'; }
  function star(x, y, r) { return p('M' + x + ' ' + (y - r) + 'q' + r * .15 + ' ' + r * .85 + ' ' + r + ' ' + r + 'q-' + r * .85 + ' ' + r * .15 + '-' + r + ' ' + r + 'q-' + r * .15 + '-' + r * .85 + '-' + r + '-' + r + 'q' + r * .85 + '-' + r * .15 + ' ' + r + '-' + r + 'z', INK); }
  var INK = 'fill="currentColor" stroke="none"', GOLD = 'fill="#d99a1e"', RED = 'fill="#b8324f"', PALE = 'fill="#f6dfa4"';
  // The drawing at the top of a page: ink lines, 160 x 100.
  var ART = {
    boards: p('M62 94 70 6M98 94 90 6M64 78H96M66 60H94M67 42H93M69 24H91') + p('M80-2l4 8 9 1-6 6 1 9-8-4-8 4 1-9-6-6 9-1z', GOLD) + star(34, 30, 9) + star(126, 54, 11) + star(38, 74, 6),
    middle: p('M10 88H150') + [24, 52, 80, 108, 136].map(function (x, i) { return p('M' + x + ' 88V52') + o(x, 42, 9, 11, GOLD) + (i % 2 ? star(x, 18, 6) : star(x, 22, 4)); }).join(''),
    tide: o(112, 26, 16, 16, PALE) + p('M8 60q12-14 24 0t24 0 24 0 24 0 24 0 24 0M8 76q12-14 24 0t24 0 24 0 24 0 24 0 24 0M20 92q12-12 24 0t24 0 24 0 24 0 24 0') + o(50, 40, 11, 11, GOLD) + p('M50 34v12'),
    daily: p('M6 14Q80 34 154 14') + [20, 44, 68, 92, 116, 140].map(function (x, i) { var y = 32 + [0, 5, 8, 8, 5, 0][i]; return p('M' + x + ' ' + (y - 12) + 'v8M' + (x - 5) + ' ' + (y - 4) + 'h10') + o(x, y + 10, 9, 13, GOLD) + p('M' + x + ' ' + (y + 24) + 'v8'); }).join('') + star(80, 86, 7),
    creature: [[18, 82, 20], [48, 62, 32], [80, 76, 20], [110, 52, 32], [142, 34, 24]].map(function (a, i) { return '<g transform="translate(' + a[0] + ' ' + a[1] + ') rotate(' + a[2] + ')">' + o(0, 4, 8, 7, i === 4 ? GOLD : INK) + o(-9, -6, 3, 4, i === 4 ? GOLD : INK) + o(-3, -11, 3, 4, i === 4 ? GOLD : INK) + o(4, -11, 3, 4, i === 4 ? GOLD : INK) + o(10, -6, 3, 4, i === 4 ? GOLD : INK) + '</g>'; }).join(''),
    badges: [[30, 34, 13], [80, 26, 17], [130, 34, 13], [52, 74, 12], [106, 74, 12]].map(function (a) { var s = ''; for (var i = 0; i < 8; i++) s += '<path d="M0-' + (a[2] + 4) + 'V-' + (a[2] + 9) + '" transform="rotate(' + i * 45 + ')"/>'; return '<g transform="translate(' + a[0] + ' ' + a[1] + ')">' + s + o(0, 0, a[2], a[2], GOLD) + '</g>'; }).join(''),
    medals: [[36, '#c98a5a', 0], [80, '#c9ccd6', 8], [124, '#e8b42e', 0]].map(function (a, i) { return p('M' + (a[0] - 14) + ' 6 ' + a[0] + ' ' + (40 + a[2]) + ' ' + (a[0] + 14) + ' 6') + o(a[0], 60 + a[2], 19, 19, 'fill="' + a[1] + '"') + p([0, 1, 2].slice(0, i + 1).map(function (n) { return 'M' + (a[0] + (n - i / 2) * 7) + ' ' + (52 + a[2]) + 'v16'; }).join('')); }).join(''),
    cup: p('M56 12H104Q104 58 80 58 56 58 56 12z', GOLD) + p('M56 20Q36 18 42 34 46 44 60 44M104 20Q124 18 118 34 114 44 100 44M80 58V78M62 90Q62 78 80 78T98 90z') + star(26, 26, 8) + star(136, 62, 9) + star(24, 72, 5),
    month: p('M26 12A30 30 0 1 0 50 62 25 25 0 0 1 26 12z', PALE) + p('M104 18l9 21 23 2-17 15 5 22-20-12-20 12 5-22-17-15 23-2z', GOLD) + p('M66 12 82 26M58 30 72 38M92 94H116M104 78V94') + star(140, 80, 6) + star(64, 84, 5),
    hill: p('M4 94Q50 90 80 40 110 90 156 94') + p('M66 34 62 12 73 21 80 8 87 21 98 12 94 34z', GOLD) + o(38, 78, 5) + p('M38 83v9') + o(122, 78, 5) + p('M122 83v9') + star(26, 32, 7) + star(136, 34, 6),
    peak: p('M6 94Q44 88 66 52 80 34 94 52 116 88 154 94z', PALE) + p('M80 42V4') + p('M80 5 112 13 80 23z', RED) + [[34, 86], [62, 80], [94, 74], [74, 58]].map(function (a) { return o(a[0], a[1], 5, 5, GOLD); }).join('') + star(28, 34, 7) + star(134, 44, 9) + star(48, 16, 5),
    squads: p('M44 94V8M116 94V8') + p('M44 10H78L68 26 78 42H44z', GOLD) + p('M116 10H82L92 26 82 42H116z', RED) + p('M62 92 98 58M98 92 62 58'),
    nap: p('M8 94 80 40 152 94', PALE) + p('M34 94 80 60 126 94') + p('M112 64V38H126V74', RED) + p('M119 30q-7-6 0-12t0-12') + p('M30 10A20 20 0 1 0 48 40 17 17 0 0 1 30 10z', GOLD) + star(66, 16, 6) + star(94, 24, 4) + star(144, 40, 5) + star(14, 60, 5),
    own: p('M34 94V48H126V94z', PALE) + p('M24 50 80 12 136 50z', RED) + p('M70 94V68H90V94') + o(50, 68, 7, 7, GOLD) + o(110, 68, 7, 7, GOLD) + p('M68 42 66 28 74 34 80 25 86 34 94 28 92 42z', GOLD) + star(24, 22, 7) + star(138, 24, 6),
    party: p('M20 62H140V72H20zM36 72V94M124 72V94', PALE) + [44, 80, 116].map(function (x, i) { return p('M' + (x - 13) + ' 44 ' + x + ' ' + (10 + i % 2 * 4) + ' ' + (x + 13) + ' 44z', i % 2 ? GOLD : RED) + o(x, 8 + i % 2 * 4, 3, 3, GOLD); }).join('') + p('M38 62V52H50V62M74 62V52H86V62M110 62V52H122V62') + star(18, 30, 6) + star(143, 32, 7) + star(62, 22, 4) + star(98, 22, 4),
    veil: p('M24 6H136V94H24z', GOLD) + p('M33 15H127V85H33z', PALE) + p('M33 85 62 48 80 68 98 40 127 78V85z', RED) + o(106, 29, 6, 6, GOLD) + [[33, 15], [51, 15], [69, 15], [33, 32], [51, 32], [33, 49]].map(function (a) { return p('M' + a[0] + ' ' + a[1] + 'h18v17h-18z', 'fill="#5d8f78"'); }).join('') + '<g transform="rotate(18 146 66)">' + p('M138 58h16v15h-16z', 'fill="#5d8f78"') + '</g>' + star(12, 28, 6) + star(148, 30, 7),
    glitter: p('M50 40 62 24H98L110 40 80 82z', PALE) + p('M50 40H110M62 24 70 40 80 82 90 40 98 24') + star(28, 26, 9) + star(134, 24, 7) + star(130, 74, 9) + star(34, 74, 6),
    evening: p('M92 10A38 38 0 1 0 118 72 32 32 0 0 1 92 10z', GOLD) + star(118, 26, 8) + star(138, 50, 6) + star(26, 28, 7) + star(106, 48, 4),
    door: p('M52 96V34Q52 6 80 6T108 34V96z', 'fill="#c9a26b"') + p('M66 96V14M94 96V14M40 96H120') + o(80, 52, 6, 6, INK) + p('M80 54 75 70H85z', INK)
  };
  function art(id) { return svg(160, 100, '<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 3) scale(1 .97)">' + ART[id] + '</g>'); }
  // The big eye in a star on the front, 200 x 200.
  function seal() {
    var s = ''; for (var i = 0; i < 12; i++) s += '<path d="M100 ' + (i % 2 ? 26 : 8) + 'L108 46H92z" transform="rotate(' + i * 30 + ' 100 100)" fill="#f0c04a"/>';
    return svg(200, 200, s + '<g fill="none" stroke="#f0c04a" stroke-width="4">' + o(100, 100, 50) + p('M60 100Q100 62 140 100 100 138 60 100z', 'fill="#1b1140"') + '</g>' + o(100, 100, 17, 17, 'fill="#f0c04a"') + o(100, 100, 7, 13, 'fill="#1b1140"') + o(105, 93, 3, 3, 'fill="#fff"'));
  }
  // The hole at the foot of the wall, 84 x 78. found: the mouse has let go of the book, and it leans beside the hole.
  function hole(found) {
    var eye = function (x) { return '<g class="eye">' + o(x, 52, 4, 5, 'fill="#ffe27a"') + o(x, 53, 1.6, 3, 'fill="#160a24"') + '</g>'; };
    return svg(84, 78, p('M20 78V48Q20 24 42 24T64 48V78z', 'fill="#8a5a34"') + p('M25 78V49Q25 29 42 29T59 49V78z', 'fill="#160a24"') + eye(36) + eye(48) +
      (found ? '<g transform="rotate(12 66 78)">' + '<path d="M50 34h28v44H50z" fill="#3a1f86"/><path d="M50 34h6v44h-6z" fill="#241058"/><path d="M58 38h16v36H58z" fill="none" stroke="#f0c04a" stroke-width="2"/>' + o(66, 56, 5, 5, 'fill="#f0c04a"') + '</g>'
        : '<g class="corner" transform="rotate(-9 42 78)"><path d="M33 64h20v14H33z" fill="#3a1f86"/><path d="M36 67h14v11H36z" fill="none" stroke="#f0c04a" stroke-width="2"/></g>'));
  }
  function roman(n) { var s = ''; [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].forEach(function (r) { while (n >= r[0]) { s += r[1]; n -= r[0]; } }); return s; }
  // [[players, points for the first]] of a page with a table of them
  function table(page) { return (page.table || []).map(function (n) { return [n, T.boardPoints(1, n)]; }); }

  var api = { PAGES: PAGES, ART: ART, art: art, seal: seal, hole: hole, roman: roman, table: table };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.StrategyBook = api;
})(typeof self !== 'undefined' ? self : this);
