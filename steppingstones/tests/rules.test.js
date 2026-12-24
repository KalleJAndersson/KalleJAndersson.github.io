/* node steppingstones/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js'), LEVELS = require('../js/levels.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('stones add, take away and double in the order you hop', function () {
  var g = R.parse({ target: 7, rows: [['-1', '.'], ['x2', '5'], ['4', '3*']] });
  assert.deepStrictEqual(R.moves(g, []), [4, 5]);
  assert.strictEqual(R.total(g, [4, 2, 0]), 7);
  assert.strictEqual(R.canLand(g, [4, 2, 0]), false, 'the fly is still there');
  assert.strictEqual(R.canLand(g, [5, 4, 2, 0]), false, '13 is not 7');
  assert.deepStrictEqual(R.moves(g, [4, 2]), [3, 0], 'sunk stones and water are out');
});

test('every level has an answer, and only a few', function () {
  assert.strictEqual(LEVELS.length, 30);
  LEVELS.forEach(function (l, i) {
    var g = R.parse(l), n = 0;
    R.eachPath(g, function (p) { if (R.canLand(g, p)) n++; });
    assert.ok(n >= 1 && n <= 3, 'level ' + (i + 1) + ' has ' + n);
  });
});

test('extra rivers: exactly one answer', function () {
  assert.strictEqual(LEVELS.EXTRA.length, 6);
  LEVELS.EXTRA.forEach(function (l, i) {
    var g = R.parse(l), n = 0;
    R.eachPath(g, function (p) { if (R.canLand(g, p)) n++; });
    assert.strictEqual(n, 1, 'X' + (i + 1));
  });
});

test('going back costs stars', function () {
  assert.deepStrictEqual([0, 1, 3, 4].map(R.stars), [3, 2, 2, 1]);
});

test('the shortest way across', function () {
  LEVELS.forEach(function (l, i) {
    var g = R.parse(l), best = Infinity;
    R.eachPath(g, function (p) { if (R.canLand(g, p)) best = Math.min(best, p.length); });
    assert.strictEqual(R.shortest(g, 99), best, 'level ' + (i + 1));
  });
});
console.log(passed + ' passed');
