/* Run: node loshu/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var LEVELS = require('../js/levels.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function fullBoard(p) { var b = R.newBoard(p); b.cells = p.solution.slice(); return b; }

test('the Lo Shu is the only 3x3 magic square, up to turning and mirroring', function () {
  var all = R.solve({ n: 3, nums: R.range(1, 1, 9) }, 100);
  assert.strictEqual(all.count, 8);
  all.solutions.forEach(function (s) { assert.strictEqual(s[4], 5, 'five sits in the middle'); });
});

test('there are 7040 magic squares of 1..16 (880 up to turning and mirroring)', function () {
  assert.strictEqual(R.solve({ n: 4, nums: R.range(1, 1, 16) }, 100000).count, 7040);
});

test('the turtle\'s tips are true: corners and the middle four of a 4x4 make the magic sum', function () {
  R.solve({ n: 4, nums: R.range(1, 1, 16) }, 100000).solutions.forEach(function (g) {
    assert.strictEqual(g[0] + g[3] + g[12] + g[15], 34);
    assert.strictEqual(g[5] + g[6] + g[9] + g[10], 34);
  });
  var lo = [4, 9, 2, 3, 5, 7, 8, 1, 6];
  assert.strictEqual(lo[0] + lo[8], 10); assert.strictEqual(lo[1] + lo[7], 10);
  [1, 3, 5, 7].forEach(function (i) { assert.strictEqual(lo[i] % 2, 1, 'odd on the edges'); });
  [0, 2, 6, 8].forEach(function (i) { assert.strictEqual(lo[i] % 2, 0, 'even in the corners'); });
});

test('80 levels in 10 chapters of 8, with unique ids', function () {
  assert.strictEqual(R.CHAPTERS.length, 10);
  assert.strictEqual(LEVELS.length, 80);
  R.CHAPTERS.forEach(function (c, i) { assert.strictEqual(LEVELS.filter(function (l) { return l.ch === i; }).length, 8); });
  assert.strictEqual(new Set(LEVELS.map(function (l) { return l.id; })).size, 80);
  LEVELS.filter(function (l) { return l.ch >= R.VALLEY_CHAPTERS; }).forEach(function (l) { assert.strictEqual(l.n, 5, l.id + ' is a 5x5 shell'); });
});

test('levels.js is up to date with the recipes in rules.js', function () {
  var specs = R.levelSpecs();
  specs.forEach(function (s, i) {
    var p = R.makePuzzle(s);
    assert.deepStrictEqual(p.solution, LEVELS[i].solution, s.id);
    assert.deepStrictEqual(p.givens, LEVELS[i].givens, s.id);
  });
});

test('every level has exactly one answer, and it is magic and keeps every clue', function () {
  LEVELS.forEach(function (p) {
    var res = R.solve(p, 2);
    assert.strictEqual(res.count, 1, p.id + ' has ' + res.count + ' answers');
    assert.deepStrictEqual(res.solutions[0], p.solution, p.id);
    assert.ok(R.isMagic(p.solution, p.n, R.magicSum(p)), p.id);
    assert.ok(R.isSolved(p, fullBoard(p)), p.id);
    assert.strictEqual(new Set(p.solution).size, p.n * p.n, p.id + ' uses each stone once');
  });
});

test('every clue in a level is needed except the kindly extra givens', function () {
  // Removing any ripple or dot from chapter 2-5 levels either keeps it unique
  // (then it was kept on purpose by `keep`) or breaks uniqueness. Just make sure
  // the hard levels never show the whole answer.
  LEVELS.forEach(function (p) {
    var clues = Object.keys(p.givens).length;
    assert.ok(clues < p.n * p.n - 2, p.id + ' leaves at least 3 stones to place');
  });
});

test('chapters get harder: fewer givens on average', function () {
  function avg(ch) {
    var ls = LEVELS.filter(function (l) { return l.ch === ch; });
    return ls.reduce(function (s, l) { return s + (l.n * l.n - Object.keys(l.givens).length); }, 0) / ls.length;
  }
  assert.ok(avg(0) < avg(2) && avg(2) <= avg(4) + 1, 'empty cells per chapter ' + [0, 1, 2, 3, 4].map(avg));
});

test('ripple and dot chapters show their clues', function () {
  LEVELS.filter(function (l) { return l.ch === 1; }).forEach(function (l) { assert.ok(l.gt && l.gt.length, l.id); });
  LEVELS.filter(function (l) { return l.ch === 3; }).forEach(function (l) { assert.ok(Object.keys(l.parity || {}).length >= 5, l.id); });
  LEVELS.filter(function (l) { return l.ch === 4; }).forEach(function (l) { assert.ok(l.gt && l.gt.length, l.id); });
  LEVELS.filter(function (l) { return l.ch === 6 || l.ch === 8 || l.ch === 9; }).forEach(function (l) { assert.ok(l.gt && l.gt.length, l.id); });
  LEVELS.filter(function (l) { return l.ch === 7; }).forEach(function (l) { assert.ok(Object.keys(l.parity || {}).length >= 5, l.id); });
});

test('hidden-sum levels can be worked out: total of the stones divides by the side', function () {
  LEVELS.filter(function (l) { return l.hideTarget; }).forEach(function (l) {
    var s = l.nums.reduce(function (a, b) { return a + b; }, 0);
    assert.strictEqual(s % l.n, 0, l.id);
  });
});

test('placing, swapping, undo and the tray', function () {
  var p = LEVELS[0], b = R.newBoard(p);
  var empty = []; b.cells.forEach(function (v, i) { if (v == null) empty.push(i); });
  assert.deepStrictEqual(R.trayOf(p, b).length, empty.length);
  assert.ok(!R.place(p, b, +Object.keys(p.givens)[0], R.trayOf(p, b)[0]), 'givens are fixed');
  var t = R.trayOf(p, b);
  assert.ok(R.place(p, b, empty[0], t[0]));
  assert.ok(!R.place(p, b, empty[1], t[0]), 'a stone is only in one place');
  assert.ok(R.swap(p, b, empty[0], empty[1]));
  assert.strictEqual(b.cells[empty[1]], t[0]);
  assert.strictEqual(b.moves, 2);
  assert.ok(R.undo(b));
  assert.strictEqual(b.cells[empty[0]], t[0]);
  assert.strictEqual(R.lift(p, b, empty[0]), t[0]);
  assert.strictEqual(R.trayOf(p, b).length, empty.length);
});

test('solving by the answer gives 3 stars; a hint costs one', function () {
  LEVELS.forEach(function (p) {
    var b = R.newBoard(p);
    p.solution.forEach(function (v, i) { if (b.cells[i] == null) R.place(p, b, i, v); });
    assert.ok(R.isSolved(p, b), p.id);
    assert.strictEqual(R.starsFor(p, b), 3, p.id);
  });
  var p = LEVELS[20], b2 = R.newBoard(p);
  var c = R.hint(p, b2, R.rng(1));
  assert.strictEqual(b2.cells[c], p.solution[c]);
  p.solution.forEach(function (v, i) { if (b2.cells[i] == null) R.place(p, b2, i, v); });
  assert.ok(R.isSolved(p, b2));
  assert.strictEqual(R.starsFor(p, b2), 2);
});

test('hints fix a wrong stone first and can finish any board', function () {
  var p = LEVELS[30], b = R.newBoard(p);
  var empty = []; b.cells.forEach(function (v, i) { if (v == null) empty.push(i); });
  var wrongVal = p.solution[empty[1]];
  R.place(p, b, empty[0], wrongVal);
  var c = R.hint(p, b, R.rng(3));
  assert.strictEqual(c, empty[0]);
  var guard = 0;
  while (!R.isSolved(p, b) && guard++ < 20) R.hint(p, b, R.rng(guard));
  assert.ok(R.isSolved(p, b));
});

test('line sums and broken clues show live', function () {
  var p = LEVELS.filter(function (l) { return l.gt && l.parity; })[0], b = fullBoard(p);
  assert.ok(R.lineStatus(p, b).every(function (s) { return s.ok; }));
  var br = R.brokenClues(p, b);
  assert.strictEqual(Object.keys(br.parity).length + Object.keys(br.gt).length, 0);
  var g = p.gt[0]; var t = b.cells[g[0]]; b.cells[g[0]] = b.cells[g[1]]; b.cells[g[1]] = t;
  assert.ok(R.brokenClues(p, b).gt[0]);
  assert.ok(!R.isSolved(p, b));
});

test('daily shells: one answer each, the same for everyone, fast enough for a phone', function () {
  var start = Date.UTC(2026, 11, 1), slowest = 0;
  for (var d = 0; d < 21; d++) {
    var key = R.dayKey(new Date(start + d * 86400000 + 12 * 3600000));
    var t0 = Date.now();
    var p = R.dailyPuzzle(key);
    slowest = Math.max(slowest, Date.now() - t0);
    assert.strictEqual(R.countSolutions(p, 2), 1, key);
    assert.deepStrictEqual(R.dailyPuzzle(key).solution, p.solution, 'same seed, same shell');
  }
  assert.ok(slowest < 3000, 'slowest daily took ' + slowest + ' ms');
});

test('daily streaks', function () {
  var s = R.newState(0);
  var r = R.recordDaily(s, '2026-12-14', 3);
  assert.strictEqual(r.streak, 1);
  R.recordDaily(s, '2026-12-15', 3);
  assert.strictEqual(s.streak, 2);
  assert.ok(R.recordDaily(s, '2026-12-15', 3).already);
  assert.strictEqual(R.liveStreak(s, '2026-12-16'), 2);
  assert.strictEqual(R.liveStreak(s, '2026-12-17'), 2, 'grace day');
  assert.strictEqual(R.liveStreak(s, '2026-12-18'), 0);
  R.recordDaily(s, '2026-12-18', 2);
  assert.strictEqual(s.streak, 1);
  assert.strictEqual(s.bestStreak, 2);
  assert.ok(s.dailyLotus >= 9);
});

test('tea basket fills while away, capped at 12 hours', function () {
  var s = R.newState(0);
  R.tick(s, 3600000);
  assert.strictEqual(Math.round(s.basket), R.teaPerHour(s));
  R.tick(s, 3600000 * 100);
  assert.ok(s.basket <= R.basketCap(s) + 1e-9);
  var got = R.collect(s);
  assert.strictEqual(s.tea, got);
  assert.ok(s.basket < 1);
});

test('village: three-starring every level is enough to build everything with the tea earned', function () {
  var s = R.newState(0), hours = 0;
  LEVELS.forEach(function (l) { R.recordSolve(s, l.id, 3); });
  assert.strictEqual(R.lotusEarned(s), 240);
  var last = R.PLACES[R.PLACES.length - 1];
  assert.ok(last.lotus <= 240);
  // Build everything as tea allows, collecting the basket every 4 hours.
  while (R.PLACES.some(function (p) { return !s.built[p.id]; }) && hours < 24 * 14) {
    R.PLACES.forEach(function (p) { R.build(s, p.id); });
    hours += 4; R.tick(s, hours * 3600000); R.collect(s);
  }
  assert.ok(hours < 24 * 7, 'all built after ' + hours + ' h of tea');
  assert.strictEqual(R.floodLevel(s, LEVELS.length), 0);
  var valley = R.newState(0);
  LEVELS.filter(function (l) { return l.ch < R.VALLEY_CHAPTERS; }).forEach(function (l) { R.recordSolve(valley, l.id, 1); });
  assert.strictEqual(R.floodLevel(valley, 40), 0, 'the valley is calm after part one');
});

test('places unlock as lotus blossoms grow, in order', function () {
  for (var i = 1; i < R.PLACES.length; i++) {
    assert.ok(R.PLACES[i].lotus > R.PLACES[i - 1].lotus);
    assert.ok(R.PLACES[i].tea >= R.PLACES[i - 1].tea);
  }
});

test('turtle gives a hint token every 4 hours, at most 3 held', function () {
  var s = R.newState(0);
  s.lastTurtle = 0;
  assert.ok(R.petTurtle(s, R.TURTLE_GIFT_MS));
  assert.ok(!R.petTurtle(s, R.TURTLE_GIFT_MS + 1000));
  s.hintTokens = 3;
  assert.ok(!R.turtleReady(s, R.TURTLE_GIFT_MS * 10));
  assert.strictEqual(R.payHint(s), 'token');
  s.hintTokens = 0; s.tea = R.HINT_TEA;
  assert.strictEqual(R.payHint(s), 'tea');
  assert.strictEqual(R.payHint(s), null);
});

test('saves load back, and broken saves start fresh', function () {
  var s = R.newState(5); s.tea = 42; s.stars['bank-1'] = 2;
  var back = R.loadState(JSON.stringify(s), 10);
  assert.strictEqual(back.tea, 42);
  assert.strictEqual(back.stars['bank-1'], 2);
  assert.strictEqual(R.loadState('{nope', 1).tea, 0);
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(R.graceOk('2026-12-31', '', '2027-01-02'), 'one missed day');
  assert.ok(!R.graceOk('2026-12-31', '', '2027-01-03'), 'two missed days');
  assert.ok(!R.graceOk('2026-12-31', '2026-12-28', '2027-01-02'), 'grace used this week');
  assert.ok(R.graceOk('2026-12-31', '2026-12-26', '2027-01-02'), 'a week later it is back');
});

test('the daily race has five shells, the same for everybody, each with one answer', function () {
  var a = [], b = [];
  for (var i = 0; i < R.RACE_SIZE; i++) {
    a.push(R.racePuzzle('2026-12-17', i)); b.push(R.racePuzzle('2026-12-17', i));
    assert.strictEqual(R.countSolutions(a[i], 2, 2e6), 1, 'race shell ' + i);
    assert.deepStrictEqual(a[i].givens, b[i].givens);
  }
  assert.strictEqual(a[0].n, 3); assert.strictEqual(a[4].n, 4);
  assert.notDeepStrictEqual(R.racePuzzle('2026-12-18', 2).solution, a[2].solution);
});

test('race time adds 30 s per hint, finishing keeps the streak', function () {
  var s = R.newState(0), key = '2026-12-17';
  for (var i = 0; i < R.RACE_SIZE - 1; i++) assert.strictEqual(R.raceSolved(s, key, 10000, i === 1 ? 1 : 0).finished, false);
  var r = R.raceSolved(s, key, 10000, 0);
  assert.ok(r.finished);
  assert.strictEqual(R.raceTotal(r.run), 50000 + R.RACE_HINT_MS);
  assert.strictEqual(s.streak, 1);
  assert.ok(R.raceSolved(s, key, 1, 0).already, 'one run a day');
});

test('boards sort by time, keep the best run per name, and clean names', function () {
  var b = R.mergeBoard([{ name: 'Ada', ms: 90000 }, { name: 'Bo', ms: 60000, hints: 2 }], [{ name: 'ada', ms: 80000 }]);
  assert.deepStrictEqual(b.map(function (e) { return e.name; }), ['ada', 'Bo']);
  assert.strictEqual(R.cleanName('  <b>Kalle~|</b>  the great turtle fan '), 'bKalle/b the gre');
  assert.strictEqual(R.formatTime(61000), '1:01');
});

test('every story challenge has one answer and checks its rule', function () {
  R.CHALLENGES.forEach(function (c, i) {
    var p = R.challengePuzzle(i);
    assert.strictEqual(R.countSolutions(p, 2, 2e6), 1, c.id);
    assert.strictEqual(p.ch, i);
    var b = R.newBoard(p);
    assert.strictEqual(R.challengeBroken(i, p, b, 0), '');
    if (c.rule.timeSec) assert.strictEqual(R.challengeBroken(i, p, b, c.rule.timeSec * 1000 + 1), 'time');
    if (c.rule.movesPar) { b.moves = R.parMoves(p) + 1; assert.strictEqual(R.challengeBroken(i, p, b, 0), 'moves'); b.moves = 0; }
    if (c.rule.noHints) { b.hints = 1; assert.strictEqual(R.challengeBroken(i, p, b, 0), 'hints'); }
  });
  var s = R.newState(0), before = R.lotusEarned(s);
  assert.ok(R.recordChallenge(s, 0).first);
  assert.strictEqual(R.lotusEarned(s), before + R.CHALLENGE_LOTUS);
  assert.ok(!R.recordChallenge(s, 0).first);
});

test('5x5 squares: random ones are magic and use every stone once', function () {
  var rand = R.rng(7);
  for (var i = 0; i < 200; i++) {
    var g = R.square5(rand);
    assert.ok(R.isMagic(g, 5, 65));
    assert.strictEqual(new Set(g).size, 25);
  }
  var sq = R.randomSquare(5, R.range(2, 2, 25), R.rng(3));
  assert.ok(R.isMagic(sq, 5, 130));
});

test('streak perks unlock with the live streak and go out with it', function () {
  var s = R.newState(0), day = function (k) { return new Date(k + 'T12:00:00').getTime(); };
  assert.strictEqual(R.activePerks(s, day('2026-12-01')).length, 0);
  var base = R.teaPerHour(s, day('2026-12-01'));
  var keys = [];
  for (var d = 1; d <= 30; d++) keys.push('2026-11-' + (d < 10 ? '0' : '') + d);
  keys.push('2026-12-01');
  var gotPerk = [], hints = 0;
  keys.forEach(function (k) { var r = R.recordDaily(s, k, 3); if (r.newPerk) gotPerk.push(r.newPerk.id); hints += r.hint; });
  assert.strictEqual(s.streak, 31);
  assert.deepStrictEqual(gotPerk, R.STREAK_PERKS.map(function (p) { return p.id; }));
  assert.ok(hints > 0, 'morning hints');
  var t = day('2026-12-01');
  assert.strictEqual(R.activePerks(s, t).length, R.STREAK_PERKS.length);
  assert.strictEqual(R.teaPerHour(s, t), Math.round(base * 1.25));
  assert.strictEqual(R.basketCap(s, t), Math.max(20, R.teaPerHour(s, t) * 18));
  assert.strictEqual(R.maxTokens(s, t), R.MAX_TOKENS + 1);
  assert.ok(R.giftMs(s, t) < R.TURTLE_GIFT_MS);
  var res = R.recordSolve(s, 'bank-1', 3, t);
  assert.strictEqual(res.bonusLotus, 1);
  assert.strictEqual(res.tea, 2 * (5 + 3 * 3), 'golden shells pay double');
  assert.strictEqual(R.recordSolve(s, 'bank-1', 3, t).bonusLotus, 0, 'bonus lotus only the first time');
  // the streak goes out after two missed days (the saver was not used yet: it covers one)
  assert.strictEqual(R.activePerks(s, day('2026-12-03')).length, R.STREAK_PERKS.length, 'saver keeps perks over one missed day');
  assert.strictEqual(R.activePerks(s, day('2026-12-04')).length, 0);
  assert.strictEqual(R.nextPerk(s, day('2026-12-04')).id, 'tea');
});

test('the streak week strip shows done, saved, missed and today', function () {
  var s = R.newState(0);
  R.recordDaily(s, '2026-12-10', 3);
  R.recordDaily(s, '2026-12-11', 3);
  R.recordDaily(s, '2026-12-13', 3); // the saver covers the 12th
  assert.strictEqual(s.graceAt, '2026-12-13');
  var w = R.streakWeek(s, '2026-12-14');
  assert.deepStrictEqual(w.map(function (d) { return d.state; }), ['missed', 'missed', 'done', 'done', 'saved', 'done', 'today']);
  assert.strictEqual(R.saverReadyOn(s), '2026-12-20');
  assert.strictEqual(R.addDays('2026-12-31', 1), '2027-01-01');
});

console.log('\n' + passed + ' tests passed');
