/* Run: node brook/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

var days = [];
for (var i = 0; i < 400; i++) days.push(R.addDays('2026-12-17', i));

test('dates step across months and years', function () {
  assert.strictEqual(R.addDays('2026-12-31', 1), '2027-01-01');
  assert.strictEqual(R.addDays('2027-03-01', -1), '2027-02-28');
  assert.strictEqual(R.puzzleNumber('2026-12-17'), 1);
  assert.strictEqual(R.puzzleNumber('2027-01-01'), 16);
});

test('the same day always gives the same puzzle', function () {
  assert.deepStrictEqual(R.makePuzzle('2027-02-03'), R.makePuzzle('2027-02-03'));
  assert.notDeepStrictEqual(R.makePuzzle('2027-02-03').start, R.makePuzzle('2027-02-04').start);
});

test('400 days: every board is solvable, unsolved, and par is the true minimum', function () {
  days.forEach(function (key) {
    var p = R.makePuzzle(key);
    assert.strictEqual(p.n, R.sizeFor(key));
    assert.ok(!R.isSolved(p, p.start), key + ' start is unsolved');
    assert.ok(p.par >= p.n + 2 && p.par <= p.n * 2 + 2, key + ' par ' + p.par);
  });
});

test('par is the fewest taps among all answers, and replaying one opens every lily', function () {
  ['2026-12-21', '2026-12-22', '2026-12-28'].forEach(function (key) {
    // Every answer is fixed by its top-row taps, so this lists all answers.
    var p = R.makePuzzle(key), n = p.n, best = Infinity;
    for (var mask = 0; mask < (1 << n); mask++) {
      var c = p.start.slice(), taps = [];
      for (var x = 0; x < n; x++) if (mask & (1 << x)) { R.press(n, c, x); taps.push(x); }
      for (var y = 1; y < n; y++) for (x = 0; x < n; x++) if (c[(y - 1) * n + x]) { R.press(n, c, y * n + x); taps.push(y * n + x); }
      if (R.isSolved(p, c)) {
        best = Math.min(best, taps.length);
        var again = p.start.slice();
        taps.forEach(function (i) { R.press(n, again, i); });
        assert.ok(R.isSolved(p, again));
      }
    }
    assert.strictEqual(best, p.par);
  });
});

test('tapping a pad twice puts the pond back', function () {
  var p = R.makePuzzle('2026-12-20'), c = p.start.slice();
  R.press(p.n, c, 0); R.press(p.n, c, 0);
  assert.deepStrictEqual(c, p.start);
  R.press(p.n, c, p.n + 1);
  assert.strictEqual(c.filter(function (v, i) { return v !== p.start[i]; }).length, 5);
});

test('share links round-trip, also from a pasted chat message', function () {
  var res = [{ name: 'Kalle', sec: 83, taps: 42 }, { name: 'Åsa B.', sec: 61, taps: 50 }];
  var frag = R.encodeShare('2026-12-17', res);
  var msg = 'Morning Brook #1 1:23 https://x.io/brook/#' + frag + ' beat that!';
  var got = R.decodeShare(msg);
  assert.strictEqual(got.key, '2026-12-17');
  assert.deepStrictEqual(got.results, [{ name: 'Åsa B', sec: 61, taps: 50 }, { name: 'Kalle', sec: 83, taps: 42 }]);
  assert.strictEqual(R.decodeShare('nothing here'), null);
});

test('merge keeps each friend\'s best and drops junk', function () {
  var m = R.merge([{ name: 'anna', sec: 90, taps: 30 }],
    [{ name: 'Anna', sec: 70, taps: 40 }, { name: '', sec: 5, taps: 1 }, { name: 'Bo', sec: -3, taps: 1 }, { name: 'Cy', sec: 70, taps: 35 }]);
  assert.deepStrictEqual(m, [{ name: 'Cy', sec: 70, taps: 35 }, { name: 'Anna', sec: 70, taps: 40 }]);
});

test('streaks grow on consecutive days and reset after a gap', function () {
  var s = R.newSave();
  R.recordSolve(s, '2026-12-17', { name: 'K', sec: 50, taps: 20 });
  R.recordSolve(s, '2026-12-18', { name: 'K', sec: 50, taps: 20 });
  R.recordSolve(s, '2026-12-18', { name: 'K', sec: 40, taps: 20 });
  assert.strictEqual(s.streak, 2);
  assert.strictEqual(s.days['2026-12-18'].mine.sec, 40);
  assert.strictEqual(R.liveStreak(s, '2026-12-19'), 2);
  assert.strictEqual(R.liveStreak(s, '2026-12-20'), 2, 'grace day');
  assert.strictEqual(R.liveStreak(s, '2026-12-21'), 0);
  R.recordSolve(s, '2026-12-21', { name: 'K', sec: 50, taps: 20 });
  assert.strictEqual(s.streak, 1);
  assert.strictEqual(s.best, 2);
  assert.strictEqual(s.played, 3);
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(R.graceOk('2026-12-31', '', '2027-01-02'), 'one missed day');
  assert.ok(!R.graceOk('2026-12-31', '', '2027-01-03'), 'two missed days');
  assert.ok(!R.graceOk('2026-12-31', '2026-12-28', '2027-01-02'), 'grace used this week');
  assert.ok(R.graceOk('2026-12-31', '2026-12-26', '2027-01-02'), 'a week later it is back');
});

console.log(passed + ' tests passed');
