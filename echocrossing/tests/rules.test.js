/* Run: node echocrossing/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var EC = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('gaits land on the right planks, counted from the start side', function () {
  assert.deepStrictEqual(EC.steps(6, { g: 'walk', o: 0, dir: 1 }), [0, 1, 2, 3, 4, 5]);
  assert.deepStrictEqual(EC.steps(6, { g: 'hop', o: 0, dir: 1 }), [0, 2, 4]);
  assert.deepStrictEqual(EC.steps(6, { g: 'hop', o: 0, dir: -1 }), [5, 3, 1]);
  assert.deepStrictEqual(EC.steps(7, { g: 'leap', o: 1, dir: 1 }), [1, 4]);
  assert.deepStrictEqual(EC.steps(6, { g: 'skip', o: 2, dir: 1 }), [0, 1, 3, 4]);
});

test('each step wears the plank by the traveller weight, a weak plank breaks', function () {
  var lv = { n: 3, swaps: 0, toll: 1, coins: 0, planks: [EC.plank('wood', 2), EC.plank('wood', 1), EC.plank('wood', 3)],
    cross: [EC.crossing('walk', 0, 0, 1), EC.crossing('walk', 0, 1, 2)] };
  var s = EC.start(lv);
  var r = EC.go(lv, s);
  assert.ok(r.ok);
  assert.deepStrictEqual(s.planks.map(function (p) { return p.hp; }), [1, 0, 2]);
  assert.strictEqual(s.coins, 1, 'toll paid');
  assert.deepStrictEqual(EC.danger(lv, s), [1, 0], 'walking back with a bag: planks 1 and 0 too weak');
  var r2 = EC.go(lv, s);
  assert.ok(!r2.ok); assert.strictEqual(r2.at, 1); assert.strictEqual(s.falls, 1);
});

test('fix costs coins and stops at full; stone costs 2 and cannot be swapped', function () {
  var lv = { n: 3, swaps: 1, toll: 1, coins: 3, planks: [EC.plank('wood', 2), EC.plank('stone', 4), EC.plank('wood', 3)],
    cross: [EC.crossing('walk', 0, 0)] };
  var s = EC.start(lv);
  assert.ok(EC.fix(s, 0)); assert.strictEqual(s.coins, 2);
  assert.ok(!EC.fix(s, 0), 'already full');
  assert.ok(EC.fix(s, 1)); assert.strictEqual(s.coins, 0);
  assert.ok(!EC.swap(s, 0, 1), 'stone is fixed in place');
  assert.ok(EC.swap(s, 0, 2)); assert.strictEqual(s.swapsLeft, 0);
  assert.ok(!EC.swap(s, 0, 2), 'no swaps left');
});

test('vine planks grow back one point after every crossing', function () {
  var lv = { n: 2, swaps: 0, toll: 0, coins: 0, planks: [EC.plank('vine', 1), EC.plank('vine', 2)],
    cross: [EC.crossing('walk', 0, 0), EC.crossing('walk', 0, 1)] };
  var s = EC.start(lv);
  EC.go(lv, s);
  assert.deepStrictEqual(s.planks.map(function (p) { return p.hp; }), [1, 2]);
});

test('every level and many daily bridges can be finished by the helper bot', function () {
  assert.strictEqual(EC.LEVELS.length, 24);
  EC.LEVELS.forEach(function (lv, k) {
    var r = EC.botRun(lv, lv.coins, false);
    assert.ok(r.won, 'level ' + (k + 1));
    assert.strictEqual(r.coins, lv.par, 'par is what the bot keeps');
    assert.ok(lv.n >= 5 && lv.n <= 9, 'fits a phone');
  });
  for (var d = 1; d <= 60; d++) {
    var lv = EC.daily(d * 7777);
    assert.ok(EC.botRun(lv, lv.coins, false).won, 'daily ' + d);
  }
});

test('levels are deterministic (same for every player)', function () {
  var a = EC.gen(1010, 0.3), b = EC.gen(1010, 0.3);
  assert.deepStrictEqual(a, b);
});

test('stars: 3 with par coins and no splash, 2 without par, 1 with a splash', function () {
  var lv = EC.LEVELS[0], s = EC.start(lv);
  s.won = true; s.coins = lv.par; assert.strictEqual(EC.starsFor(lv, s), 3);
  s.coins = lv.par - 1; assert.strictEqual(EC.starsFor(lv, s), 2);
  s.falls = 1; assert.strictEqual(EC.starsFor(lv, s), 1);
});

console.log(passed + ' tests passed');
