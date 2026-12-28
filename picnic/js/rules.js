/* Picnic Pack: game rules with no DOM, so Node can test and simulate them. */
(function (root) {
  'use strict';

  var SIZE = 8;
  var DAILY_TARGET = 1000;

  // Ants smell the food. One climbs onto a treat every few drops and counts down. Pack that treat away in a full
  // line and the ant tumbles off for points. If it is still there at zero, the treat becomes an anthill, which
  // blocks its row and column until a line right beside it is packed away.
  var HILL = '#', ANT_WAIT = 7, ANT_POINTS = 40, ANTS_MAX = 3, ANTS_DAILY_FROM = '2026-12-30';

  // Each treat is a shape plus the food drawn on it. Shapes are rotated here,
  // so every orientation is its own piece in the deal.
  var FOODS = {
    berry:    { emoji: '🫐', color: '#6f7fd6', name: 'Blueberry' },
    straw:    { emoji: '🍓', color: '#e8646a', name: 'Strawberries' },
    bread:    { emoji: '🥖', color: '#e0a85a', name: 'Baguette' },
    cheese:   { emoji: '🧀', color: '#f2c94c', name: 'Cheese' },
    sandwich: { emoji: '🥪', color: '#d9a066', name: 'Sandwiches' },
    carrot:   { emoji: '🥕', color: '#f08a3c', name: 'Carrots' },
    grape:    { emoji: '🍇', color: '#9b6bc8', name: 'Grapes' },
    melon:    { emoji: '🍉', color: '#5fb36b', name: 'Melon' },
    lemon:    { emoji: '🍋', color: '#f5dd5c', name: 'Lemons' },
    croissant:{ emoji: '🥐', color: '#d4924a', name: 'Croissants' },
    cake:     { emoji: '🍰', color: '#f29bb5', name: 'Cake' },
    pie:      { emoji: '🥧', color: '#c8834a', name: 'Pie' }
  };

  // [food, cells, rotations to make, weight per orientation]
  var BASE = [
    ['berry',    [[0, 0]], 1, 3],
    ['straw',    [[0, 0], [0, 1]], 2, 4],
    ['bread',    [[0, 0], [0, 1], [0, 2]], 2, 4],
    ['cheese',   [[0, 0], [1, 0], [1, 1]], 4, 3],
    ['sandwich', [[0, 0], [0, 1], [1, 0], [1, 1]], 1, 6],
    ['carrot',   [[0, 0], [0, 1], [0, 2], [0, 3]], 2, 3],
    ['grape',    [[0, 0], [0, 1], [0, 2], [1, 1]], 4, 2],
    ['melon',    [[0, 1], [0, 2], [1, 0], [1, 1]], 2, 2],
    ['melon',    [[0, 0], [0, 1], [1, 1], [1, 2]], 2, 2],
    ['lemon',    [[0, 0], [1, 0], [2, 0], [2, 1]], 4, 2],
    ['lemon',    [[0, 1], [1, 1], [2, 1], [2, 0]], 4, 2],
    ['croissant',[[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], 4, 1.5],
    ['cake',     [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], 2, 2],
    ['bread',    [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], 2, 1.5],
    ['pie',      [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], 1, 2]
  ];

  function normalize(cells) {
    var mr = Infinity, mc = Infinity;
    cells.forEach(function (c) { mr = Math.min(mr, c[0]); mc = Math.min(mc, c[1]); });
    return cells.map(function (c) { return [c[0] - mr, c[1] - mc]; })
      .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
  }
  function rotate(cells) { return normalize(cells.map(function (c) { return [c[1], -c[0]]; })); }

  var PIECES = [];
  BASE.forEach(function (b) {
    var cells = normalize(b[1]);
    for (var r = 0; r < b[2]; r++) {
      PIECES.push({ id: PIECES.length, food: b[0], cells: cells, weight: b[3] });
      cells = rotate(cells);
    }
  });
  var TOTAL_WEIGHT = PIECES.reduce(function (s, p) { return s + p.weight; }, 0);

  // Small seeded random generator (mulberry32). State is one integer so a
  // game in progress can be saved.
  function rand(g) {
    g.rng = (g.rng + 0x6D2B79F5) | 0;
    var t = g.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function seedOf(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h | 0;
  }

  function pickPiece(g) {
    var x = rand(g) * TOTAL_WEIGHT;
    for (var i = 0; i < PIECES.length; i++) { x -= PIECES[i].weight; if (x < 0) return PIECES[i].id; }
    return PIECES[PIECES.length - 1].id;
  }

  function emptyBoard() {
    var b = [];
    for (var i = 0; i < SIZE * SIZE; i++) b.push('');
    return b;
  }

  function newGame(seed, mode, calm) {
    var g = { board: emptyBoard(), tray: [], score: 0, combo: 0, lines: 0, placed: 0,
      rng: seed | 0, mode: mode || 'classic', over: false, clears: [] };
    if (!calm) { g.ants = []; g.antRng = (seed ^ 0x5bd1e995) | 0; g.antNext = 5; g.shooed = 0; }
    deal(g);
    return g;
  }

  function canPlace(board, pieceId, row, col) {
    var p = PIECES[pieceId];
    for (var i = 0; i < p.cells.length; i++) {
      var r = row + p.cells[i][0], c = col + p.cells[i][1];
      if (r < 0 || c < 0 || r >= SIZE || c >= SIZE) return false;
      if (board[r * SIZE + c]) return false;
    }
    return true;
  }

  function fitsAnywhere(board, pieceId) {
    for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) if (canPlace(board, pieceId, r, c)) return true;
    return false;
  }

  // A fresh tray of three. The deal is kind: if none of the three fits, it
  // draws again (up to a few times) so a game rarely ends on a deal alone.
  function deal(g) {
    for (var tries = 0; tries < 4; tries++) {
      g.tray = [pickPiece(g), pickPiece(g), pickPiece(g)];
      if (g.tray.some(function (id) { return fitsAnywhere(g.board, id); })) break;
    }
    g.over = !hasMove(g);
  }

  function hasMove(g) {
    return g.tray.some(function (id) { return id !== null && fitsAnywhere(g.board, id); });
  }

  // Rows and columns that would be full after putting the piece down.
  function linesAfter(board, pieceId, row, col) {
    var b = board.slice();
    PIECES[pieceId].cells.forEach(function (c) { b[(row + c[0]) * SIZE + col + c[1]] = 'x'; });
    var rows = [], cols = [];
    for (var i = 0; i < SIZE; i++) {
      var rf = true, cf = true;
      for (var j = 0; j < SIZE; j++) { var a = b[i * SIZE + j], d = b[j * SIZE + i]; if (!a || a === HILL) rf = false; if (!d || d === HILL) cf = false; }
      if (rf) rows.push(i);
      if (cf) cols.push(i);
    }
    return { rows: rows, cols: cols };
  }

  function clearPoints(lines, combo) {
    if (!lines) return 0;
    return 40 * lines * (lines + 1) * Math.max(1, combo);
  }

  // The ants' turn, after a drop. cleared: the cells packed away just now.
  function antsMove(g, cleared) {
    var out = { shooed: [], dug: [], flat: [], came: -1, points: 0 }, was = {};
    if (!g.ants) return out;
    cleared.forEach(function (i) { was[i] = 1; });
    g.ants = g.ants.filter(function (a) {
      if (was[a.i]) { out.shooed.push(a.i); return false; }
      if (--a.t > 0) return true;
      g.board[a.i] = HILL; out.dug.push(a.i); return false;
    });
    g.shooed += out.shooed.length;
    out.points = ANT_POINTS * out.shooed.length * (out.shooed.length + 1) / 2 * Math.max(1, g.combo);
    if (cleared.length) g.board.forEach(function (v, i) {
      if (v !== HILL || out.dug.indexOf(i) >= 0) return;
      var c = i % SIZE;
      if (was[i - SIZE] || was[i + SIZE] || (c && was[i - 1]) || (c < SIZE - 1 && was[i + 1])) { g.board[i] = ''; out.flat.push(i); }
    });
    if (g.placed >= g.antNext && g.ants.length < ANTS_MAX) {
      var food = [];
      g.board.forEach(function (v, i) { if (v && v !== HILL && !g.ants.some(function (a) { return a.i === i; })) food.push(i); });
      if (food.length) {
        var o = { rng: g.antRng }; out.came = food[Math.floor(rand(o) * food.length)]; g.antRng = o.rng;
        g.ants.push({ i: out.came, t: ANT_WAIT });
        g.antNext = g.placed + (g.placed > 90 ? 4 : g.placed > 40 ? 5 : 6);
      }
    }
    return out;
  }

  // Put tray slot down at row/col. Returns what happened, or null if it can't go there.
  function place(g, slot, row, col) {
    var id = g.tray[slot];
    if (id === null || id === undefined || g.over || !canPlace(g.board, id, row, col)) return null;
    var p = PIECES[id];
    var lines = linesAfter(g.board, id, row, col);
    p.cells.forEach(function (c) { g.board[(row + c[0]) * SIZE + col + c[1]] = p.food; });
    var n = lines.rows.length + lines.cols.length;
    var cleared = {};
    lines.rows.forEach(function (r) { for (var c = 0; c < SIZE; c++) cleared[r * SIZE + c] = 1; });
    lines.cols.forEach(function (c) { for (var r = 0; r < SIZE; r++) cleared[r * SIZE + c] = 1; });
    var cells = Object.keys(cleared).map(Number);
    cells.forEach(function (i) { g.board[i] = ''; });
    g.combo = n ? g.combo + 1 : 0;
    var pts = p.cells.length + clearPoints(n, g.combo);
    var empty = g.board.every(function (v) { return !v; });
    if (empty && n) pts += 300;
    g.lines += n;
    g.placed++;
    var ants = antsMove(g, cells);
    pts += ants.points;
    g.score += pts;
    g.clears.push(n);
    g.tray[slot] = null;
    if (g.tray.every(function (t) { return t === null; })) deal(g);
    else g.over = !hasMove(g);
    return { points: pts, lines: n, rows: lines.rows, cols: lines.cols, cleared: cells, combo: g.combo, spotless: empty && n > 0, ants: ants };
  }

  // ---- dates, daily picnic and streaks ----
  function dateKey(d) {
    function two(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  }
  function daysBetween(a, b) {
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function dailyGame(key) { return newGame(dailySeed(key), 'daily', key < ANTS_DAILY_FROM); }
  function dailySeed(key) { return seedOf('picnic-' + key); }
  // '2026-12-25' -> '25 Dec'
  function dateLabel(key) { var p = key.split('-'); return +p[2] + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[p[1] - 1]; }

  function newSave() {
    return { best: 0, games: 0, daily: { last: '', streak: 0, bestStreak: 0, scores: {}, done: {} }, sound: true, current: null, dailyRun: null };
  }

  // Grace day: a streak survives one missed day, at most once a week.
  function graceGap(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, key) {
    return !!last && graceGap(last, key) === 2 && (!graceAt || graceGap(graceAt, key) >= 7);
  }

  // Record a finished daily try. Only the first time past the target in a
  // day counts toward the streak; later tries can still raise the day's best.
  function finishDaily(s, key, score) {
    var d = s.daily;
    d.scores[key] = Math.max(d.scores[key] || 0, score);
    if (score < DAILY_TARGET || d.done[key]) return { streak: d.streak, newlyDone: false };
    var gap = d.last ? daysBetween(d.last, key) : 99;
    var grace = graceOk(d.last, d.graceAt, key);
    if (grace) d.graceAt = key;
    d.streak = gap === 1 || grace ? d.streak + 1 : 1;
    d.bestStreak = Math.max(d.bestStreak, d.streak);
    d.last = key;
    d.done[key] = true;
    return { streak: d.streak, newlyDone: true };
  }

  function streakAlive(s, key) {
    if (!s.daily.last) return false;
    var gap = daysBetween(s.daily.last, key);
    return gap === 0 || gap === 1 || graceOk(s.daily.last, s.daily.graceAt, key);
  }
  function shownStreak(s, key) { return streakAlive(s, key) ? s.daily.streak : 0; }

  function stars(score) { return score >= DAILY_TARGET * 5 ? 3 : score >= DAILY_TARGET * 2.5 ? 2 : score >= DAILY_TARGET ? 1 : 0; }

  // Emoji result to share, without spoilers: one basket per line cleared, in rows of ten.
  function shareText(key, score, streak, lines) {
    var st = stars(score);
    var row = '';
    for (var i = 0; i < Math.min(lines, 30); i++) { row += '🧺'; if (i % 10 === 9) row += '\n'; }
    return 'Picnic Pack ' + dateLabel(key) + '\n' +
      (st ? '⭐'.repeat(st) + '☆'.repeat(3 - st) : '🐜 picnic spoiled') + ' ' + score + ' pts' +
      (streak ? ' · 🔥' + streak : '') + '\n' + row.trim() +
      (lines > 30 ? ' +' + (lines - 30) : '') + '\nkallejandersson.github.io/picnic/';
  }

  var api = {
    SIZE: SIZE, DAILY_TARGET: DAILY_TARGET, FOODS: FOODS, PIECES: PIECES,
    HILL: HILL, ANT_WAIT: ANT_WAIT, ANT_POINTS: ANT_POINTS, dailyGame: dailyGame,
    newGame: newGame, canPlace: canPlace, fitsAnywhere: fitsAnywhere, hasMove: hasMove,
    linesAfter: linesAfter, place: place, clearPoints: clearPoints, seedOf: seedOf,
    dateKey: dateKey, daysBetween: daysBetween, graceOk: graceOk, dailySeed: dailySeed, dateLabel: dateLabel,
    newSave: newSave, finishDaily: finishDaily, streakAlive: streakAlive, shownStreak: shownStreak,
    stars: stars, shareText: shareText
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PP = api;
})(this);
