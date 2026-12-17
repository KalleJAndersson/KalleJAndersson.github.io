/* Run: node spiceshelf/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var SS = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('pour moves the whole matching top run that fits', function () {
  var j = [[1, 0, 0], [0], []];
  assert.strictEqual(SS.pourAmount(j, 0, 1), 2);
  var out = SS.pour(j, 0, 1);
  assert.deepStrictEqual(out, [[1], [0, 0, 0], []]);
  assert.deepStrictEqual(j[0], [1, 0, 0], 'input not mutated');
});

test('pour only fills up to the jar size', function () {
  var out = SS.pour([[0, 0, 0], [1, 0, 0]], 0, 1);
  assert.deepStrictEqual(out, [[0, 0], [1, 0, 0, 0]]);
});

test('cannot pour onto a different spice, a full jar, or from a finished jar', function () {
  assert.strictEqual(SS.pour([[0], [1]], 0, 1), null);
  assert.strictEqual(SS.pour([[0], [0, 1, 1, 0]], 0, 1), null);
  assert.strictEqual(SS.pour([[2, 2, 2, 2], []], 0, 1), null);
  assert.strictEqual(SS.pour([[0, 0], []], 0, 1), null, 'pointless pour of single-spice jar into empty');
});

test('solved means each jar empty or full of one spice', function () {
  assert.ok(SS.isSolved([[1, 1, 1, 1], [], [0, 0, 0, 0]]));
  assert.ok(!SS.isSolved([[1, 1, 1], [1], [0, 0, 0, 0]]));
});

test('levels are deterministic and solvable by replaying the solver', function () {
  for (var n = 1; n <= 30; n++) {
    var a = SS.level(n), b = SS.level(n);
    assert.deepStrictEqual(a, b);
    assert.strictEqual(a.length, SS.levelSpec(n).spices + 2);
    var path = SS.solve(a);
    assert.ok(path, 'level ' + n + ' solvable');
    var js = a;
    path.forEach(function (m) { js = SS.pour(js, m[0], m[1]); assert.ok(js); });
    assert.ok(SS.isSolved(js));
  }
});

test('daily shelf is the same for everyone on a date and differs by date', function () {
  var a = SS.daily('2026-12-17'), b = SS.daily('2026-12-17'), c = SS.daily('2026-12-18');
  assert.deepStrictEqual(a, b);
  assert.notDeepStrictEqual(a, c);
  assert.strictEqual(a.length, SS.DAILY_SPICES + 2);
});

test('streak grows on consecutive days, resets after a gap', function () {
  var s = SS.bumpStreak(null, '2026-12-31');
  assert.strictEqual(s.count, 1);
  s = SS.bumpStreak(s, '2026-12-31');
  assert.strictEqual(s.count, 1, 'same day twice counts once');
  s = SS.bumpStreak(s, '2027-01-01');
  assert.strictEqual(s.count, 2, 'across new year');
  s = SS.bumpStreak(s, '2027-01-02');
  assert.strictEqual(s.count, 3);
  assert.strictEqual(SS.liveStreak(s, '2027-01-03'), 3, 'still alive the next day');
  assert.strictEqual(SS.liveStreak(s, '2027-01-04'), 3, 'grace day');
  assert.strictEqual(SS.liveStreak(s, '2027-01-05'), 0, 'gone after two missed days');
  s = SS.bumpStreak(s, '2027-01-05');
  assert.strictEqual(s.count, 1);
  assert.strictEqual(s.best, 3);
});

test('share text lists spices, pours and streak', function () {
  var t = SS.shareText('2026-12-17', 31, 2, 4, [[0, 0, 0, 0], [], [1, 1, 1, 1]]);
  assert.ok(t.indexOf('🟥🟨') > 0);
  assert.ok(t.indexOf('31 pours, 2 undos') > 0);
  assert.ok(t.indexOf('🔥 4') > 0);
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(SS.graceOk('2026-12-31', '', '2027-01-02'), 'one missed day');
  assert.ok(!SS.graceOk('2026-12-31', '', '2027-01-03'), 'two missed days');
  assert.ok(!SS.graceOk('2026-12-31', '2026-12-28', '2027-01-02'), 'grace used this week');
  assert.ok(SS.graceOk('2026-12-31', '2026-12-26', '2027-01-02'), 'a week later it is back');
});

console.log(passed + ' tests passed');
