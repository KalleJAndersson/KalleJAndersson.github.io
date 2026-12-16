/* Run: node scoops/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var SC = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function freshDay(seed) {
  var run = SC.newRun(seed || 1);
  var day = SC.newDay(run);
  return { run: run, day: day };
}

test('days are deterministic for a seed and grow over the week', function () {
  var a = freshDay(5).day, b = freshDay(5).day;
  assert.deepStrictEqual(a.queue, b.queue);
  assert.strictEqual(SC.customersForDay(1), 5);
  assert(SC.customersForDay(7) > SC.customersForDay(1));
  assert.deepStrictEqual(SC.flavorsForDay(1), ['vanilla', 'strawberry', 'chocolate']);
  assert.strictEqual(SC.flavorsForDay(7).length, 6);
  a.queue.forEach(function (c) {
    assert(c.order.length >= 1 && c.order.length <= SC.maxScoopsForDay(1));
    c.order.forEach(function (f) { assert(SC.flavorsForDay(1).indexOf(f) >= 0); });
  });
});

test('a centred stack stands and stays put while it melts', function () {
  var g = freshDay(2), run = g.run, day = g.day;
  day.cone.stack = [{ flavor: 'vanilla', x: 0, melt: 0 }, { flavor: 'mint', x: 0, melt: 0 }, { flavor: 'mango', x: 0, melt: 0 }];
  day.waitLeft = 1e9;
  for (var i = 0; i < 300; i++) SC.step(run, day, 1 / 30);
  assert.strictEqual(day.cone.stack.length, 3);
  assert(Math.abs(day.cone.stack[2].x) < 1e-9);
  assert(day.cone.stack[0].melt > 0.3);
});

test('a scoop dropped too far off the one below falls', function () {
  var g = freshDay(3), run = g.run, day = g.day;
  day.cone.stack = [{ flavor: 'vanilla', x: 0, melt: 0 }];
  day.cone.stack.push({ flavor: 'chocolate', x: SC.TUNING.slip + 0.1, melt: 0 });
  assert.strictEqual(SC.tipLevel(run, day.cone.stack), 1);
  day.cone.stack.pop();
  day.cone.stack.push({ flavor: 'chocolate', x: SC.TUNING.slip - 0.1, melt: 0 });
  assert.strictEqual(SC.tipLevel(run, day.cone.stack), -1);
});

test('the top scoops count as one weight: a lean can be balanced back', function () {
  var run = SC.newRun(1);
  var s = SC.TUNING.slip;
  // second scoop leans right past the limit on its own, the third pulls it back
  var st = [{ x: 0 }, { x: s * 0.9 }, { x: 0.1 }];
  assert.strictEqual(SC.tipLevel(run, st), -1);
  // the whole stack is too far right for the cone
  assert.strictEqual(SC.tipLevel(run, [{ x: SC.coneHalf(run) + 0.05 }]), 0);
});

test('a slightly wonky scoop creeps as it melts and tips in the end', function () {
  var g = freshDay(4), run = g.run, day = g.day;
  day.waitLeft = 1e9;
  day.cone.stack = [{ flavor: 'vanilla', x: 0, melt: 0 }, { flavor: 'mint', x: 0.35, melt: 0 }];
  var fell = 0;
  for (var i = 0; i < 30 * 30 && !fell; i++) fell = SC.step(run, day, 1 / 30).fell;
  assert.strictEqual(fell, 1, 'the leaning scoop slid off');
  assert.strictEqual(day.cone.stack.length, 1);
});

test('the freezer fan slows melting', function () {
  var a = freshDay(6), b = freshDay(6);
  b.run.upgrades.fan = 3;
  [a, b].forEach(function (g) { g.day.waitLeft = 1e9; g.day.cone.stack = [{ flavor: 'vanilla', x: 0, melt: 0 }]; for (var i = 0; i < 90; i++) SC.step(g.run, g.day, 1 / 30); });
  assert(b.day.cone.stack[0].melt < a.day.cone.stack[0].melt);
});

test('drop lands at the scooper and the steady scooper swings less', function () {
  var g = freshDay(7), run = g.run, day = g.day;
  day.cone.phase = Math.PI / 2;
  var x = SC.scooperX(run, day);
  assert(Math.abs(x - SC.swingAmp(run, 0)) < 1e-9);
  var before = SC.swingAmp(run, 2);
  run.upgrades.steady = 2;
  assert(SC.swingAmp(run, 2) < before);
  day.cone.phase = 0;
  var res = SC.drop(run, day, 'vanilla');
  assert(res.ok && res.fell === 0 && day.cone.stack.length === 1);
});

test('a neat right cone pays more than a wonky or wrong one', function () {
  function payFor(stack) {
    var g = freshDay(8), run = g.run, day = g.day;
    var c = SC.current(day);
    c.order = ['vanilla', 'chocolate'];
    day.cone.stack = stack;
    return SC.grade(run, day);
  }
  var neat = payFor([{ flavor: 'vanilla', x: 0, melt: 0 }, { flavor: 'chocolate', x: 0, melt: 0 }]);
  var wonky = payFor([{ flavor: 'vanilla', x: 0.3, melt: 0.5 }, { flavor: 'chocolate', x: 0.8, melt: 0.5 }]);
  var wrong = payFor([{ flavor: 'chocolate', x: 0, melt: 0 }, { flavor: 'vanilla', x: 0, melt: 0 }]);
  assert(neat.exact && neat.perfect && neat.mood === 'delighted');
  assert(wonky.exact && !wonky.perfect);
  assert(neat.pay > wonky.pay && wonky.pay > wrong.pay);
  assert.strictEqual(wrong.mood, 'grumpy');
});

test('serving moves to the next customer and impatient ones leave', function () {
  var g = freshDay(9), run = g.run, day = g.day;
  day.cone.stack = [{ flavor: SC.current(day).order[0], x: 0, melt: 0 }];
  var g1 = SC.serve(run, day);
  assert(g1.pay > 0 && day.idx === 1 && run.coins === g1.pay);
  var ev = SC.step(run, day, day.waitLeft + 0.01);
  assert(ev.left && day.left === 1 && day.idx === 2);
  assert.strictEqual(SC.serve(run, day), null, 'cannot serve an empty cone');
});

test('the shop sells each upgrade three times', function () {
  var run = SC.newRun(1);
  run.coins = 1000;
  assert(SC.buy(run, 'waffle') && SC.buy(run, 'waffle') && SC.buy(run, 'waffle'));
  assert(!SC.buy(run, 'waffle'));
  assert.strictEqual(SC.upgradeCost(run, 'waffle'), null);
  assert(SC.coneHalf(run) > SC.TUNING.coneHalf);
  run.coins = 0;
  assert(!SC.buy(run, 'fan'));
});

test('balance: careful play earns 3 stars, mashing only about 1', function () {
  var careful = { window: 0.18, react: 0.35 }, mash = { window: 9, react: 0.4 };
  var cs = 0, ms = 0, n = 6;
  for (var s = 1; s <= n; s++) {
    sim.play(s, careful).days.forEach(function (d) { cs += d.stars; });
    sim.play(s, mash).days.forEach(function (d) { ms += d.stars; });
  }
  cs /= n * 7; ms /= n * 7;
  assert(cs >= 2.8, 'careful avg ' + cs);
  assert(ms <= 1.8, 'mash avg ' + ms);
});

console.log(passed + ' tests passed');
