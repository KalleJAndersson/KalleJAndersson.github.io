/* node quilt/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0, SEEDS = 60;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
var all = [];
for (var n = 1; n <= R.LEVELS.length; n++) for (var s = 1; s <= SEEDS; s++) all.push([n, n * 1000 + s]);
var quilts = all.map(function (x) { return R.newQuilt(x[0], x[1]); });

test('every level can always be made', function () {
  quilts.forEach(function (q, i) { assert.ok(q, 'level ' + all[i][0] + ' seed ' + all[i][1]); });
});

test('the same seed gives the same quilt', function () {
  assert.deepStrictEqual(R.newQuilt(16, 5), R.newQuilt(16, 5));
  assert.notDeepStrictEqual(R.newQuilt(16, 5), R.newQuilt(16, 6));
});

test('every hole has exactly one answer among different options', function () {
  quilts.forEach(function (q) {
    if (q.spec.moth) return;
    assert.ok(R.fair(q));
    q.holes.forEach(function (h) {
      var o = q.options[h];
      assert.strictEqual(o.length, q.spec.opts);
      assert.strictEqual(o.filter(function (x) { return R.same(x, q.cells[h]); }).length, 1);
      assert.strictEqual(new Set(o.map(function (x) { return JSON.stringify(x); })).size, o.length);
      o.forEach(function (x) { assert.ok(x.count >= 1 && x.count <= 5); });
    });
  });
});

test('a moth quilt has exactly one spoiled patch', function () {
  quilts.forEach(function (q) {
    if (!q.spec.moth) return;
    assert.deepStrictEqual(R.suspects(q), [q.moth]);
    assert.ok(!R.same(q.cells[q.moth], q.real));
  });
});

test('sewing and spotting', function () {
  quilts.forEach(function (q) {
    if (q.spec.moth) {
      assert.ok(!R.spot(q, (q.moth + 1) % q.cells.length) && !q.done);
      assert.ok(R.spot(q, q.moth) && q.done);
      return;
    }
    q.holes.forEach(function (h) {
      q.options[h].forEach(function (o, i) { if (!R.same(o, q.cells[h])) assert.ok(!R.sew(q, h, i)); });
      q.options[h].some(function (o, i) { return R.sew(q, h, i); });
    });
    assert.ok(q.done);
  });
});

console.log(passed + ' passed');
