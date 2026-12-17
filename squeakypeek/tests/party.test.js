/* Run: node squeakypeek/tests/party.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/party-rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('right guesses score more when quicker; wrong and missing guesses score nothing', function () {
  assert(R.guessPoints(2) > R.guessPoints(20));
  assert.strictEqual(R.guessPoints(R.LIMIT + 10), R.GUESS_BASE);
  var r = R.scoreRound({ guessers: ['a', 'b', 'c'], answer: 1, strokes: 8, limit: R.LIMIT,
    guesses: { a: { card: 1, secs: 5, used: 2 }, b: { card: 0, secs: 3, used: 1 } } });
  assert.deepStrictEqual(r.right, ['a']); assert.deepStrictEqual(r.wrong, ['b']); assert.deepStrictEqual(r.missed, ['c']);
  assert(r.guess.a > R.GUESS_BASE && r.guess.b === 0 && r.guess.c === 0);
});

test('the cleaner scores per right guesser, more when they needed fewer swipes', function () {
  function clean(used) {
    return R.scoreRound({ guessers: ['a', 'b'], answer: 0, strokes: 8, limit: R.LIMIT,
      guesses: { a: { card: 0, secs: 9, used: used }, b: { card: 0, secs: 9, used: used } } }).clean;
  }
  assert(clean(2) > clean(6));
  assert.strictEqual(clean(8), 2 * R.CLEAN_PER_RIGHT);
  var none = R.scoreRound({ guessers: ['a'], answer: 0, strokes: 8, limit: R.LIMIT, guesses: { a: { card: 2, secs: 1, used: 0 } } });
  assert.strictEqual(none.clean, 0, 'no one got it, no points for the cleaner');
});

test('everyone cleans once per lap, never twice in a row', function () {
  for (var seed = 1; seed < 50; seed++) {
    var o = R.turnOrder(['a', 'b', 'c'], 2, seed);
    assert.strictEqual(o.length, 6);
    ['a', 'b', 'c'].forEach(function (p) { assert.strictEqual(o.filter(function (x) { return x === p; }).length, 2); });
    for (var i = 1; i < o.length; i++) assert.notStrictEqual(o[i], o[i - 1]);
  }
});

test('standings and awards', function () {
  var st = R.standings([{ pid: 'a', name: 'A', guess: 900, clean: 100 }, { pid: 'b', name: 'B', guess: 300, clean: 800 }, { pid: 'c', name: 'C', guess: 0, clean: 0 }]);
  assert.deepStrictEqual(st.list.map(function (p) { return p.pid; }), ['b', 'a', 'c']);
  assert.strictEqual(st.sharpest, 'a'); assert.strictEqual(st.cleaner, 'b');
});

test('names, codes and swipe messages are cleaned', function () {
  assert.strictEqual(R.cleanName('  <b>Kalle</b>!!  '), 'bKalleb');
  assert.strictEqual(R.cleanCode('ab-cd9e'), 'ABCD');
  assert.strictEqual(R.roomCode(function () { return 0; }), 'AAAA');
  assert.deepStrictEqual(R.cleanSeg([0.1, '0.2', 9, -5]), [0.1, 0.2, 1.6, -0.2]);
  assert.strictEqual(R.cleanSeg([1, 2, 3]), null);
  assert.strictEqual(R.cleanSeg([1, 2, 3, 'x']), null);
});

console.log(passed + ' tests passed');
