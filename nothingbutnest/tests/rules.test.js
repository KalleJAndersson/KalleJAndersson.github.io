/* node nothingbutnest/tests/rules.test.js */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), L = require('../js/levels.js'), n = 0;
function test(name, f) { f(); n++; console.log('ok  ' + name); }
var DEG = Math.PI / 180;

test('30 levels and 6 expert levels, every nest can be hit in many ways', function () {
  assert.strictEqual(L.length, 36);
  L.forEach(function (stages, i) {
    assert.ok(stages.length >= 3 && stages.length <= 6);
    stages.forEach(function (st, k) {
      var hits = 0; for (var a = -160; a <= -20; a += 4) for (var p = 0.04; p <= 1; p += 0.06) if (R.run(st, a * DEG, p, 0).done === 'in') hits++;
      assert.ok(hits >= 4, 'level ' + (i + 1) + ' nest ' + (k + 1) + ': ' + hits);
    });
  });
});
test('every nest can be hit clean, so a lost heart can always come back', function () {
  L.forEach(function (stages, i) { stages.forEach(function (st, k) {
    for (var t = 0; t < 3; t += 0.9) for (var a = -160; a <= -20; a += 2) for (var p = 0.04; p <= 1; p += 0.04) { var b = R.run(st, a * DEG, p, t); if (b.done === 'in' && !b.touched) return; }
    assert.fail('level ' + (i + 1) + ' nest ' + (k + 1));
  }); });
});
test('one flap for each throw, and only in the air', function () {
  var st = { s: 4.5, n: [2, 5] }, b = R.ball(st);
  assert.ok(!R.flap(b)); R.toss(b, -1.2, 0.5); for (var i = 0; i < 60; i++) R.step(st, b, 0);
  var v = b.vy; assert.ok(R.flap(b)); assert.ok(b.vy < v); assert.ok(!R.flap(b));
});
test('a miss costs a heart, a clean one gives it back, never more than three', function () {
  var g = R.create(L[0]);
  R.count(g, { done: 'out' }); assert.strictEqual(g.hearts, 2);
  R.count(g, { done: 'in', touched: true }); assert.strictEqual(g.hearts, 2);
  assert.ok(R.count(g, { done: 'in', touched: false }).back); assert.strictEqual(g.hearts, 3);
  R.count(g, { done: 'in', touched: false }); assert.strictEqual(g.hearts, 3); assert.ok(g.won);
  g = R.create(L[0]); for (var i = 0; i < 3; i++) R.count(g, { done: 'out' }); assert.ok(g.over && !g.won);
});
test('the daily is the same for everyone and changes', function () {
  assert.deepStrictEqual(R.daily(L, 20261225), R.daily(L, 20261225)); assert.notDeepStrictEqual(R.daily(L, 20261225), R.daily(L, 20261226));
  for (var s = 0; s < 200; s++) assert.strictEqual(R.daily(L, s * 991).length, 8);
});
test('a mirrored nest plays the same', function () {
  L.slice(6, 30).forEach(function (stages) { var st = stages[0], m = R.mirror(st); for (var a = -150; a < -30; a += 15) assert.strictEqual(R.run(st, a * DEG, 0.55, 1).done, R.run(m, Math.PI - a * DEG, 0.55, 1).done); });
});
console.log(n + ' tests passed');
