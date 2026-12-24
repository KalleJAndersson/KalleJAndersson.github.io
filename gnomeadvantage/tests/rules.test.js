/* node gnomeadvantage/tests/rules.test.js */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), L = require('../js/levels.js'), n = 0;
function test(name, f) { f(); n++; console.log('ok  ' + name); }
function onPhone(st, k) { for (var u = 0.1; u < 1; u += 0.1) { var p = R.at(st, k, u); if (Math.abs(p.x) > 0.136 * (p.z + 13.85)) return false; } return true; }

test('30 levels and 6 expert levels, a goal is possible wherever the dog waits', function () {
  assert.strictEqual(L.length, 36);
  L.forEach(function (stages, i) { stages.forEach(function (st, k) {
    [-1.9, -1, 0, 1, 1.9].forEach(function (home) {
      for (var t = 0; t < 4; t += 0.5) for (var x = -3.3; x <= 3.3; x += 0.3) for (var y = 0.3; y < 2.5; y += 0.3) for (var b = -3; b <= 3; b += 0.6) { var q = { x: x, y: y, bend: b }; if (R.run(st, q, home, t).done === 'goal' && onPhone(st, q)) return; }
      assert.fail('level ' + (i + 1) + ' kick ' + (k + 1) + ' dog at ' + home);
    });
  }); });
});
test('a curl fools the dog where a straight one does not', function () {
  var st = { b: 0, v: 3.4, g: [], c: [2.8, 2] };
  assert.strictEqual(R.run(st, { x: 2.8, y: 0.6, bend: 0 }, 0, 0).done, 'dog');
  assert.strictEqual(R.run(st, { x: 2.8, y: 0.6, bend: -3 }, 0, 0).done, 'goal');
});
test('the dog remembers the side, and never leaves the goal', function () {
  var h = 0; for (var i = 0; i < 9; i++) h = R.learn(h, 3.4); assert.ok(h > 1 && h <= 1.9); assert.ok(R.learn(h, -3.4) < 0);
});
test('low under a jumping gnome, not through a standing one', function () {
  var k = { x: 0, y: 0.25, bend: 0 }, up = { b: 0, v: 0, g: [['j', 0, 9, 0]], c: [3, 2] }, on = { b: 0, v: 0, g: [['s', 0, 9, 0]], c: [3, 2] };
  assert.strictEqual(R.run(on, k, 1.9, 0).done, 'gnome');
  var under = 0; for (var t = 0; t < 2.4; t += 0.05) if (R.run(up, k, 1.9, t).done !== 'gnome') under++; assert.ok(under > 5);
});
test('hearts: a miss costs one, the bell gives one back', function () {
  var g = R.create(L[0]), k = { x: 1, y: 1, bend: 0 };
  R.count(g, { done: 'wide', k: k }); assert.strictEqual(g.hearts, 2);
  assert.ok(R.count(g, { done: 'goal', bell: true, k: k }).back); assert.strictEqual(g.hearts, 3);
  R.count(g, { done: 'goal', k: k }); R.count(g, { done: 'goal', k: k }); assert.ok(g.won);
});
test('the daily is the same for everyone and changes', function () {
  assert.deepStrictEqual(R.daily(L, 20261225), R.daily(L, 20261225)); assert.notDeepStrictEqual(R.daily(L, 20261225), R.daily(L, 20261226));
  for (var s = 0; s < 200; s++) assert.strictEqual(R.daily(L, s * 991).length, 8);
});
console.log(n + ' tests passed');
