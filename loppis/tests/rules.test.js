/* Run: node loppis/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var ALL = require('../js/puzzles.js');
var P = ALL.daily;
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('every puzzle has four crates of four different words', function () {
  P.concat(ALL.levels, ALL.extra).forEach(function (raw, i) {
    var g = R.parse(raw), seen = {};
    assert.strictEqual(g.length, 4, 'puzzle ' + (i + 1));
    g.forEach(function (c) {
      assert.ok(c.name.length > 0);
      assert.strictEqual(c.words.length, 4, 'puzzle ' + (i + 1) + ' ' + c.name);
      c.words.forEach(function (w) {
        assert.ok(/^[A-Z]+$/.test(w), 'odd word ' + w);
        assert.ok(w.length <= 13, 'too long for a phone tile: ' + w);
        assert.ok(!seen[w], 'puzzle ' + (i + 1) + ' repeats ' + w);
        seen[w] = 1;
      });
    });
  });
});

test('day 1 is 17 Dec 2026, Christmas Eve is day 8, New Year is day 15', function () {
  assert.strictEqual(R.dayNumber(new Date(2026, 11, 17, 0, 1)), 1);
  assert.strictEqual(R.dayNumber(new Date(2026, 11, 17, 23, 59)), 1);
  assert.strictEqual(R.dayNumber(new Date(2026, 11, 24, 9)), 8);
  assert.ok(R.puzzleFor(8, P).groups[0].name.indexOf('Christmas') >= 0);
  assert.strictEqual(R.puzzleFor(15, P).groups[0].name, "New Year's Eve");
  assert.strictEqual(R.dayNumber(new Date(2027, 2, 31, 12)), 105); // across the summer-time switch
});

test('puzzles cycle and the tile order is the same for everyone on a day', function () {
  assert.deepStrictEqual(R.puzzleFor(1, P).groups, R.puzzleFor(1 + P.length, P).groups);
  assert.deepStrictEqual(R.puzzleFor(5, P).order, R.puzzleFor(5, P).order);
  assert.notDeepStrictEqual(R.puzzleFor(1, P).order, R.puzzleFor(1 + P.length, P).order);
});

test('a perfect game wins with every coin left and shares four rows', function () {
  var p = R.puzzleFor(1, P), st = R.newState(p);
  p.groups.slice().reverse().forEach(function (g) { assert.ok('correct' in R.guess(p, st, g.words)); });
  assert.ok(st.won && st.done);
  assert.strictEqual(st.order.length, 0);
  var s = R.shareText(st, 3).split('\n');
  assert.strictEqual(s[0], 'Flea Market Crates 17 Dec 🧺 4/4 coins left');
  assert.strictEqual(s[1], '🍒🍒🍒🍒');
  assert.strictEqual(s[5], '🔥 3 days in a row');
});

test('one away, repeats are free, four mistakes end the day', function () {
  var p = R.puzzleFor(2, P), st = R.newState(p), g = p.groups;
  var near = g[0].words.slice(0, 3).concat([g[1].words[0]]);
  var r = R.guess(p, st, near);
  assert.ok(r.wrong && r.oneAway);
  assert.ok(R.guess(p, st, near.slice().reverse()).repeat);
  assert.strictEqual(st.mistakes, 1);
  var mix = function (k) { return [g[0].words[k], g[1].words[k], g[2].words[k], g[3].words[k]]; };
  assert.ok(!R.guess(p, st, mix(0)).oneAway);
  R.guess(p, st, mix(1)); r = R.guess(p, st, mix(2));
  assert.ok(r.lost && st.done && !st.won);
  assert.ok(R.guess(p, st, g[0].words).error);
});

test('streak counts days solved in a row and breaks on a loss or a skipped day', function () {
  var s = R.newStats();
  R.finish(s, 1, true, 0); R.finish(s, 2, true, 2); R.finish(s, 2, true, 0);
  assert.strictEqual(s.streak, 2); assert.strictEqual(s.played, 2);
  assert.strictEqual(R.currentStreak(s, 3), 2);
  assert.strictEqual(R.currentStreak(s, 4), 2, 'grace day');
  assert.strictEqual(R.currentStreak(s, 5), 0);
  R.finish(s, 5, true, 1); assert.strictEqual(s.streak, 1);
  R.finish(s, 6, false, 4); assert.strictEqual(s.streak, 0); assert.strictEqual(s.best, 2);
  assert.deepStrictEqual(s.mistakes, [1, 1, 1, 0]);
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(R.graceOk(1, 0, 3), 'one missed day');
  assert.ok(!R.graceOk(1, 0, 4), 'two missed days');
  assert.ok(!R.graceOk(10, 6, 12), 'grace used this week');
  assert.ok(R.graceOk(10, 5, 12), 'a week later it is back');
});

test('30 levels and 6 expert levels, no puzzle twice', function () {
  assert.strictEqual(ALL.levels.length, 30);
  assert.strictEqual(ALL.extra.length, 6);
  var seen = {};
  P.concat(ALL.levels, ALL.extra).forEach(function (raw) { raw.forEach(function (c) { assert.ok(!seen[c], c); seen[c] = 1; }); });
});

test('expert levels allow one mistake, ordinary levels three', function () {
  [[29, 4], [30, 2]].forEach(function (x) {
    var p = R.levelFor(x[0], ALL), st = R.newState(p), g = p.groups;
    assert.strictEqual(p.coins, x[1]);
    for (var k = 0; k < x[1]; k++) {
      assert.ok(!st.done);
      R.guess(p, st, [g[0].words[k], g[1].words[k], g[2].words[k], g[3].words[k]]);
    }
    assert.ok(st.done && !st.won);
  });
  assert.deepStrictEqual(R.levelFor(30, ALL).groups, R.parse(ALL.extra[0]));
  assert.deepStrictEqual([0, 1, 2, 3].map(R.starsFor), [3, 2, 1, 1]);
});

test('a half-played Swedish day starts again, a finished one stays', function () {
  var p = R.puzzleFor(8, P), old = { day: 8, order: ['SILL', 'OSLO'], done: false };
  assert.ok(!R.fits(p, old));
  assert.ok(R.fits(p, { day: 8, order: [], done: true }));
  assert.ok(R.fits(p, R.newState(p)));
  assert.ok(!R.fits(p, R.newState(R.puzzleFor(7, P))));
  assert.ok(!R.fits(p, null));
});

console.log(passed + ' tests passed');
