/* Run: node picnic/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var PP = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('every piece is inside a 5x5 box, starts at 0,0 and has a food', function () {
  PP.PIECES.forEach(function (p) {
    assert(PP.FOODS[p.food], p.food);
    assert(p.cells.some(function (c) { return c[0] === 0; }));
    assert(p.cells.some(function (c) { return c[1] === 0; }));
    p.cells.forEach(function (c) { assert(c[0] < 5 && c[1] < 5); });
  });
});

test('the same seed deals the same picnic', function () {
  var a = PP.newGame(PP.dailySeed('2026-12-17')), b = PP.newGame(PP.dailySeed('2026-12-17'));
  assert.deepStrictEqual(a.tray, b.tray);
  var c = PP.newGame(PP.dailySeed('2026-12-18'));
  assert.notDeepStrictEqual([a.tray, a.rng], [c.tray, c.rng]);
});

test('a full row clears and scores', function () {
  var g = PP.newGame(1);
  for (var c = 0; c < 7; c++) g.board[c] = 'cheese';
  g.tray = [0, 0, 0]; // blueberry, one cell
  var r = PP.place(g, 0, 0, 7);
  assert.strictEqual(r.lines, 1);
  assert(g.board.every(function (v) { return !v; }));
  assert.strictEqual(r.points, 1 + PP.clearPoints(1, 1) + 300);
  assert.strictEqual(g.tray[0], null);
});

test('row and column together count as two lines', function () {
  var g = PP.newGame(1);
  for (var i = 1; i < 8; i++) { g.board[i] = 'x'; g.board[i * 8] = 'x'; }
  g.tray = [0, 0, 0];
  var r = PP.place(g, 0, 0, 0);
  assert.strictEqual(r.lines, 2);
  assert.strictEqual(r.cleared.length, 15);
});

test('cannot place outside or on top', function () {
  var g = PP.newGame(1);
  g.board[0] = 'x';
  g.tray = [0, 0, 0];
  assert.strictEqual(PP.place(g, 0, 0, 0), null);
  assert.strictEqual(PP.place(g, 0, 8, 0), null);
});

test('a new tray is dealt when all three are used', function () {
  var g = PP.newGame(5);
  g.tray = [0, 0, 0];
  PP.place(g, 0, 0, 0); PP.place(g, 1, 0, 1); PP.place(g, 2, 0, 2);
  assert(g.tray.every(function (t) { return t !== null; }));
});

test('daily streak grows on consecutive days and restarts after a gap', function () {
  var s = PP.newSave();
  assert.strictEqual(PP.finishDaily(s, '2026-12-17', 500).newlyDone, false);
  assert.strictEqual(s.daily.streak, 0);
  PP.finishDaily(s, '2026-12-17', PP.DAILY_TARGET);
  PP.finishDaily(s, '2026-12-17', 9999);
  assert.strictEqual(s.daily.streak, 1);
  assert.strictEqual(s.daily.scores['2026-12-17'], 9999);
  PP.finishDaily(s, '2026-12-18', 2000);
  assert.strictEqual(s.daily.streak, 2);
  assert.strictEqual(PP.shownStreak(s, '2026-12-19'), 2);
  assert.strictEqual(PP.shownStreak(s, '2026-12-20'), 2, 'grace day');
  assert.strictEqual(PP.shownStreak(s, '2026-12-21'), 0);
  PP.finishDaily(s, '2026-12-21', 2000);
  assert.strictEqual(s.daily.streak, 1);
  assert.strictEqual(s.daily.bestStreak, 2);
  PP.finishDaily(s, '2027-01-01', 2000); PP.finishDaily(s, '2026-12-31', 2000);
});

test('streak works across month and year ends', function () {
  assert.strictEqual(PP.daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.strictEqual(PP.daysBetween('2027-02-28', '2027-03-01'), 1);
  assert.strictEqual(PP.dateLabel('2026-12-17'), '17 Dec');
});

test('share text has stars, score and streak', function () {
  var t = PP.shareText('2026-12-18', 2600, 3, 12);
  assert(t.indexOf('18 Dec') > 0 && t.indexOf('⭐⭐☆') >= 0 && t.indexOf('🔥3') >= 0 && t.indexOf('2600') >= 0);
});

test('an ant comes, and packing its treat away shoos it for points', function () {
  var g = PP.newGame(1); g.antNext = 99;
  for (var c = 0; c < 7; c++) g.board[c] = 'cheese';
  g.board[40] = 'pie'; g.ants = [{ i: 3, t: 2 }, { i: 40, t: 2 }]; g.tray = [0, 0, 0];
  var r = PP.place(g, 0, 0, 7);
  assert.deepStrictEqual(r.ants.shooed, [3]); assert.strictEqual(r.points, 1 + PP.clearPoints(1, 1) + PP.ANT_POINTS);
  assert.deepStrictEqual(g.ants, [{ i: 40, t: 1 }]);
});
test('an ant left alone digs an anthill, which blocks its row until a line beside it is packed', function () {
  var g = PP.newGame(1); g.antNext = 99;
  for (var c = 0; c < 7; c++) g.board[c] = 'cheese';
  g.ants = [{ i: 3, t: 1 }]; g.tray = [0, 0, 0];
  g.board[0] = ''; PP.place(g, 0, 0, 0); assert.strictEqual(g.board[3], PP.HILL);
  g.tray = [0, 0, 0]; assert.strictEqual(PP.place(g, 0, 0, 7).lines, 0);
  for (c = 0; c < 7; c++) g.board[8 + c] = 'cheese';
  var r = PP.place(g, 1, 1, 7); assert.deepStrictEqual(r.ants.flat, [3]); assert.strictEqual(g.board[3], '');
});
test('ants start with the picnic of 30 Dec, and a game saved before them goes on without', function () {
  assert.ok(!PP.dailyGame('2026-12-29').ants); assert.ok(PP.dailyGame('2026-12-30').ants);
  assert.deepStrictEqual(PP.dailyGame('2026-12-30').tray, PP.newGame(PP.dailySeed('2026-12-30'), 'daily', true).tray);
  var g = PP.newGame(3, 'classic', true); g.tray = [0, 0, 0]; assert.strictEqual(PP.place(g, 0, 0, 0).ants.came, -1);
});

test('balance: careful play clears the daily target most days, random play does not', function () {
  var careful = sim.run('careful', 10), rnd = sim.run('random', 20);
  assert(parseInt(careful.hitTarget, 10) >= 6, JSON.stringify(careful));
  assert(parseInt(rnd.hitTarget, 10) <= 2, JSON.stringify(rnd));
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(PP.graceOk('2026-12-31', '', '2027-01-02'), 'one missed day');
  assert.ok(!PP.graceOk('2026-12-31', '', '2027-01-03'), 'two missed days');
  assert.ok(!PP.graceOk('2026-12-31', '2026-12-28', '2027-01-02'), 'grace used this week');
  assert.ok(PP.graceOk('2026-12-31', '2026-12-26', '2027-01-02'), 'a week later it is back');
});

console.log(passed + ' tests passed');
