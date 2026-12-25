/* node dayforknight/tests/rules.test.js   (tools/bot.js prints how runs go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), run = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function go(g, secs) { for (var i = 0; i < secs / R.STEP && !g.over; i++) R.step(g, R.STEP); }
// an empty road with only these islands
function road(list) { var g = R.newGame(1); g.things = []; g.land = list.map(function (p, i) { return { x: p[0], y: p[1], w: p[2], kind: p[3], no: i }; }).concat([{ x: 500, y: 0, w: 9, kind: 2, no: 99 }]); g.on = g.land[0]; return g; }

test('every jump flips the time, also the second one in the air, and there is no third', function () {
  var g = road([[-5, 0, 30, R.DAY]]); assert.ok(R.jump(g)); assert.strictEqual(g.time, R.NIGHT); go(g, 0.1); assert.ok(R.jump(g)); assert.strictEqual(g.time, R.DAY); go(g, 0.1); assert.ok(!R.jump(g)); assert.strictEqual(g.time, R.DAY);
});
test('an island only carries the knight in its own time, a wall always', function () {
  var g = road([[-5, 0, 30, R.DAY]]); R.jump(g); go(g, 1.2); assert.ok(!g.on, 'fell through a sun island at night');
  g = road([[-5, 0, 30, R.DAY]]); R.jump(g); go(g, 0.3); R.jump(g); go(g, 1.2); assert.ok(g.on, 'two jumps lead back');
  g = road([[-5, 0, 30, R.WALL]]); R.jump(g); go(g, 1.2); assert.ok(g.on);
});
test('a fall costs a heart, and the owl puts him down on the next island in its time', function () {
  var g = road([[-5, 0, 6, R.DAY], [14, 1, 30, R.NIGHT]]); go(g, 3.4); assert.strictEqual(g.hearts, 2); assert.ok(g.on === g.land[0] || g.on.kind === R.NIGHT); assert.strictEqual(g.time, R.NIGHT); assert.ok(g.on);
});
test('dragons bite when awake and give points when asleep', function () {
  var g = road([[-5, 0, 60, R.WALL]]); g.things.push({ type: 'foe', x: 5, y: 0, kind: R.DAY }); go(g, 1.5); assert.strictEqual(g.hearts, 2);
  g = road([[-5, 0, 60, R.WALL]]); g.things.push({ type: 'foe', x: 5, y: 0, kind: R.NIGHT }); go(g, 1.5); assert.strictEqual(g.hearts, 3); assert.strictEqual(g.asleep, 1);
});
test('coins count only in their own time, and raise the multiplier until he is hurt', function () {
  var g = road([[-5, 0, 60, R.WALL]]), i; for (i = 0; i < 13; i++) g.things.push({ type: 'coin', x: 2 + i, y: 0.6, kind: R.DAY }); g.things.push({ type: 'coin', x: 3, y: 0.6, kind: R.NIGHT }); go(g, 3); assert.strictEqual(g.coins, 13); assert.strictEqual(g.mult, 2);
});
test('a bell flips the time without a jump', function () { var g = road([[-5, 0, 10, R.DAY], [5, 0, 30, R.NIGHT]]); g.land[1].seam = true; g.things.push({ type: 'bell', x: 5, y: 0, kind: R.NIGHT }); go(g, 2.5); assert.strictEqual(g.hearts, 3); assert.strictEqual(g.time, R.NIGHT); assert.ok(g.on); });
test('the road can always be done: a perfect player gets 1,200 metres on 8 roads', function () { for (var i = 1; i <= 8; i++) { var g = run(i * 7, 0, 0, 180); assert.strictEqual(g.hearts, 3, 'seed ' + i * 7 + ' hurt at ' + g.x); assert.ok(g.x > 1200, String(g.x)); } assert.deepStrictEqual(run.lost, []); });
test('better timing gives more points, and a clumsy round still ends', function () { function mid(m, f) { return [1, 2, 3, 4, 5, 6, 7].map(function (i) { return run(i, m, f, 300).score; }).sort(function (a, b) { return a - b; })[3]; } var low = mid(0.14, 0.2), high = mid(0.07, 0.04); assert.ok(high > low * 4, low + ' ' + high); });
test('the same seed gives the same road', function () { assert.deepStrictEqual(R.newGame(9).land, R.newGame(9).land); assert.notDeepStrictEqual(R.newGame(9).land, R.newGame(10).land); });
console.log(passed + ' tests passed');
