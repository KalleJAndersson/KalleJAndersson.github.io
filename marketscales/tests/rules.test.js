/* node marketscales/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js'), LEVELS = require('../js/levels.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('the heavier side goes down', function () {
  var w = { apple: 2, melon: 6 };
  assert.strictEqual(R.tilt(['melon'], ['apple', 'apple', 'apple'], w), 0);
  assert.strictEqual(R.tilt(['melon'], ['apple', 'w5'], w), 1);
  assert.strictEqual(R.tilt(['melon'], ['w5'], w), -1);
});

test('every level can be worked out from its clues, and needs all of them', function () {
  assert.strictEqual(LEVELS.length, 30);
  assert.strictEqual(LEVELS.EXTRA.length, 6);
  LEVELS.concat(LEVELS.EXTRA).forEach(function (l, i) {
    var name = 'level ' + (i + 1);
    assert.ok(R.fits(l.clues, l.w), name + ' clues are true');
    var a = R.answers(l, l.clues, 14);
    assert.ok(a.length, name + ' has a certain answer');
    assert.ok(a.some(function (p) { return p.length <= 5; }), name + ' fits in the pan');
    assert.ok(a.every(function (p) { return R.tilt(l.left, p, l.w) === 0; }), name + ' answer balances');
    if (l.clues.length > 1) l.clues.forEach(function (c) {
      assert.strictEqual(R.answers(l, l.clues.filter(function (d) { return d !== c; }), 9).length, 0, name + ' has a spare clue');
    });
  });
});

test('three tries, one star less each time', function () {
  assert.deepStrictEqual([0, 1, 2, 3].map(R.stars), [3, 2, 1, 0]);
});

test('the fewest pieces that balance', function () {
  assert.strictEqual(R.fewest({ left: ['melon'], w: { melon: 4, apple: 2, lemon: 1 }, stock: { apple: 2, lemon: 4 } }), 2);
  LEVELS.concat(LEVELS.EXTRA).forEach(function (l, i) { assert.ok(R.fewest(l) <= 6, 'level ' + (i + 1)); });
});
console.log(passed + ' passed');
