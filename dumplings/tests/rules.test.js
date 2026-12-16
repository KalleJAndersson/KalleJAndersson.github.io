/* Run: node dumplings/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var DG = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
var deg = Math.PI / 180;

function order(shape, pleats, filling) { return { shape: shape, pleats: pleats, filling: filling || 'pork' }; }
function perfect(o) { return { filling: o.filling, fill: 1, angles: DG.idealAngles(o.shape, o.pleats, 0.3) }; }

test('ideal pinches give even gaps for every shape', function () {
  DG.SHAPE_ORDER.forEach(function (k) {
    var sh = DG.SHAPES[k];
    for (var n = sh.min; n <= sh.max; n++) {
      var g = DG.gaps(k, DG.idealAngles(k, n, 1.1));
      assert.strictEqual(g.length, sh.closed ? n : n + 1, k + ' gap count');
      g.forEach(function (v) { assert(Math.abs(v - 1) < 1e-9, k + ' gap ' + v); });
    }
  });
});

test('a closed shape does not care where you start', function () {
  var a = DG.judge(order('square', 4), { filling: 'pork', fill: 1, angles: DG.idealAngles('square', 4, 0) });
  var b = DG.judge(order('square', 4), { filling: 'pork', fill: 1, angles: DG.idealAngles('square', 4, 2.5) });
  assert.strictEqual(a.neat, 1); assert.strictEqual(b.neat, 1);
});

test('half-moon taps on the bottom half snap to a fold corner', function () {
  assert.strictEqual(DG.clampArc(0.3), DG.ARC_END);
  assert.strictEqual(DG.clampArc(2.9), DG.ARC_START);
  assert.strictEqual(DG.clampArc(-Math.PI / 2), 1.5 * Math.PI);
});

test('neat folds and the right amount of filling are Perfect', function () {
  DG.SHAPE_ORDER.forEach(function (k) {
    var o = order(k, DG.SHAPES[k].max);
    var v = DG.judge(o, perfect(o));
    assert.strictEqual(v.grade, 'perfect', k);
    assert(!v.burst);
  });
});

test('wobbly pinches score lower than neat ones', function () {
  var o = order('triangle', 3);
  var neat = DG.judge(o, perfect(o));
  var wobbly = DG.judge(o, { filling: 'pork', fill: 1, angles: [0, 100 * deg, 230 * deg] });
  assert(wobbly.neat < neat.neat);
  assert(wobbly.quality < neat.quality);
});

test('overfilling bursts, and messy folds burst sooner', function () {
  var o = order('square', 4);
  assert(DG.judge(o, { filling: 'pork', fill: 1.6, angles: DG.idealAngles('square', 4) }).burst, 'way too full');
  var full = 1.2;
  assert(!DG.judge(o, { filling: 'pork', fill: full, angles: DG.idealAngles('square', 4) }).burst, 'neat holds');
  var messy = [0, 40 * deg, 90 * deg, 180 * deg];   // a 180 degree gap
  assert(DG.judge(o, { filling: 'pork', fill: full, angles: messy }).burst, 'messy bursts');
});

test('stretchy dough raises the burst limit', function () {
  var o = order('square', 4), a = { filling: 'pork', fill: 1.38, angles: DG.idealAngles('square', 4) };
  var s = DG.newRun(1);
  assert(DG.judge(o, a, s).burst);
  s.perks.push('stretchy');
  assert(!DG.judge(o, a, s).burst);
});

test('wrong filling pays half, chili oil pays more', function () {
  var s = DG.newRun(1); s.day = 1;
  var o = order('halfmoon', 3, 'pork');
  var right = DG.payFor(o, DG.judge(o, perfect(o), s), s);
  var w = perfect(o); w.filling = 'veg';
  var wrong = DG.payFor(o, DG.judge(o, w, s), s);
  assert.strictEqual(wrong, Math.round(right / 2));
  s.perks.push('chili');
  assert(DG.payFor(o, DG.judge(o, perfect(o), s), s) > right);
});

test('pleats and later days pay more', function () {
  assert(DG.price(order('purse', 10), 1) > DG.price(order('purse', 6), 1));
  assert(DG.price(order('triangle', 3), 8) > DG.price(order('triangle', 3), 1));
});

test('shapes and fillings unlock over the days', function () {
  assert.deepStrictEqual(DG.unlockedShapes(1), ['triangle']);
  assert(DG.unlockedShapes(4).indexOf('purse') < 0);
  assert(DG.unlockedShapes(5).indexOf('purse') >= 0);
  var s = DG.newRun(9); DG.startDay(s);
  for (var i = 0; i < 30; i++) {
    var o = DG.makeOrder(s);
    assert.strictEqual(o.shape, 'triangle');
    assert(['pork', 'veg'].indexOf(o.filling) >= 0);
  }
});

test('the same seed gives the same orders', function () {
  var a = DG.startDay(DG.newRun(42)), b = DG.startDay(DG.newRun(42));
  assert.deepStrictEqual(a.order, b.order);
});

test('a day fills a basket, steams, pays and checks the quota', function () {
  var s = DG.newRun(5); DG.startDay(s);
  while (!DG.basketFull(s)) DG.submit(s, perfect(s.order));
  assert.strictEqual(s.basket.length, 4);
  assert.strictEqual(s.order, null);
  var res = DG.steam(s);
  assert(res.passed && !s.over);
  assert.strictEqual(s.coins, res.earned);
  DG.startDay(s);
  while (!DG.basketFull(s)) DG.submit(s, { filling: s.order.filling, fill: 1.69, angles: [] });
  res = DG.steam(s);
  assert.strictEqual(res.earned, 0);
  assert(!res.passed && s.over);
});

test('lucky cat saves only the first burst of a day', function () {
  var s = DG.newRun(6); s.perks.push('cat'); DG.startDay(s);
  while (!DG.basketFull(s)) DG.submit(s, { filling: s.order.filling, fill: 1.69, angles: DG.idealAngles(s.order.shape, s.order.pleats) });
  DG.steam(s);
  var grades = s.basket.map(function (b) { return b.verdict.grade; });
  assert.deepStrictEqual(grades, ['good', 'burst', 'burst', 'burst']);
});

test('the shop sells only what it offers, for coins', function () {
  var s = DG.newRun(3); s.coins = 100;
  DG.rollOffers(s);
  assert.strictEqual(s.offers.length, 3);
  var k = s.offers[0], c = DG.perkCost(s, k);
  assert(DG.buy(s, k));
  assert.strictEqual(s.coins, 100 - c);
  assert(!DG.buy(s, k), 'cannot buy twice');
  var missing = DG.PERK_ORDER.filter(function (p) { return s.offers.indexOf(p) < 0 && s.perks.indexOf(p) < 0; })[0];
  assert(!DG.buy(s, missing));
});

test('bigger steamer adds a basket slot', function () {
  var s = DG.newRun(1);
  assert.strictEqual(DG.basketSize(s), 4);
  s.perks.push('steamer');
  assert.strictEqual(DG.basketSize(s), 5);
});

test('quota grows every day and faster in endless mode', function () {
  for (var d = 1; d < 20; d++) assert(DG.quota(d + 1) > DG.quota(d));
  assert(DG.quota(12) / DG.quota(11) > DG.quota(9) / DG.quota(8));
});

console.log('\n' + passed + ' tests passed');
