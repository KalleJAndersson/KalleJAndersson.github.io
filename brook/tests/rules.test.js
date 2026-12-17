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

test('400 days: solution is solved, start is not, par matches', function () {
  days.forEach(function (key) {
    var p = R.makePuzzle(key);
    assert.strictEqual(p.n, R.sizeFor(key));
    assert.ok(p.solution.every(function (m) { return m > 0; }), key + ' every tile has water');
    assert.ok(R.isSolved(p, p.solution), key + ' solution solves');
    assert.ok(!R.isSolved(p, p.start), key + ' start is unsolved');
    assert.ok(p.par >= p.n * 2, key + ' par is not trivial: ' + p.par);
    var crossings = p.solution.filter(function (m) { return m === 15; }).length;
    assert.ok(crossings <= 1, key + ' crossings ' + crossings);
  });
});

test('tapping each tile toward the solution solves it in exactly par taps', function () {
  var p = R.makePuzzle('2026-12-20');
  var t = p.start.slice(), taps = 0;
  for (var i = 0; i < t.length; i++) {
    while (t[i] !== p.solution[i]) { t[i] = R.rotate(t[i]); taps++; }
  }
  assert.strictEqual(taps, p.par);
  assert.ok(R.isSolved(p, t));
});

test('a loose end makes the board unsolved', function () {
  var p = R.makePuzzle('2026-12-21');
  var t = p.solution.slice();
  var k = t.findIndex(function (m) { return m !== 5 && m !== 10 && m !== 15; });
  t[k] = R.rotate(t[k]);
  assert.ok(!R.isSolved(p, t));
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
  assert.strictEqual(R.liveStreak(s, '2026-12-20'), 0);
  R.recordSolve(s, '2026-12-21', { name: 'K', sec: 50, taps: 20 });
  assert.strictEqual(s.streak, 1);
  assert.strictEqual(s.best, 2);
  assert.strictEqual(s.played, 3);
});

console.log(passed + ' tests passed');
