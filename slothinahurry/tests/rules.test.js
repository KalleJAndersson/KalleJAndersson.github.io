/* node slothinahurry/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), plan = require('../tools/planner.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(g, secs) { for (var i = 0; i < secs / R.STEP && !g.over; i++) R.step(g, R.STEP); }
function swing(seed, from) { var g = R.newGame(seed || 1); R.begin(g); for (var i = 0; i < 2000 && !(g.vx > 0 && R.angle(g) > from); i++) R.step(g, R.STEP); return g; }

test('nothing moves before the first press', function () { var g = R.newGame(1), x = g.x; run(g, 2); assert.strictEqual(g.x, x); assert.strictEqual(g.sleep, 0); });
test('letting go in the bright part is perfect: combo up, more awake', function () {
  var g = swing(1, 0.75), tired = g.sleep; assert.strictEqual(R.quality(g), 2); assert.strictEqual(R.release(g), 2); assert.strictEqual(g.combo, 2); assert.ok(g.sleep < tired || !g.sleep); assert.ok(!g.on);
});
test('letting go too early breaks the combo', function () { var g = swing(1, -0.2); g.combo = 7; assert.strictEqual(R.release(g), -1, 'the first vine waits'); g.on.id = 0.5; assert.strictEqual(R.release(g), 0); assert.strictEqual(g.combo, 1); });
test('holding grabs a vine ahead, never the one just left', function () { var g = swing(2, 0.75), old = g.on.id; R.release(g); R.press(g); run(g, 1.2); assert.ok(g.on && g.on.id > old); });
test('every metre is worth the combo', function () { var g = swing(1, 0.6); g.combo = 10; var s = g.score, d = g.dist; g.things = []; run(g, 0.15); assert.ok(g.dist > d); assert.strictEqual(g.score - s, (g.dist - d) * 10); });
test('hanging about: the sloth falls asleep', function () { var g = R.newGame(1); R.begin(g); run(g, 20); assert.strictEqual(g.why, 'asleep'); });
test('dry vines snap, the river ends the round', function () {
  var g = R.newGame(1); g.on.kind = 'dry'; g.things = []; R.begin(g); run(g, R.SNAP + 0.1); assert.ok(g.vines[0].gone && (!g.on || g.on.id > 0)); g.hold = false; g.on = null; run(g, 4); assert.strictEqual(g.why, 'splash');
});
test('a hippo throws the sloth back up', function () { var g = swing(1, 0.7); g.hold = false; g.on = null; g.x = 30; g.y = 11; g.vx = 5; g.vy = 6; g.things = [{ kind: 'hippo', x: 30.4, y: R.WATER - 0.1, r: 1.25 }]; run(g, 0.3); assert.strictEqual(g.hops, 1); assert.ok(g.vy < 0); });
test('the jungle can be crossed: a player that thinks ahead gets far', function () { var far = [1, 3, 5].map(function (s) { return plan(s, 60).dist; }); far.forEach(function (d) { assert.ok(d > 400, far.join()); }); });
test('the same seed gives the same jungle', function () { var a = round(5, 1, 40), b = round(5, 1, 40); assert.strictEqual(a.score, b.score); });
test('every round ends, and better timing gives more points', function () {
  function mid(s) { var a = []; for (var i = 1; i <= 30; i++) { var g = round(i, s, 1500); assert.ok(g.over); a.push(g.score); } return a.sort(function (x, y) { return x - y; })[15]; }
  var low = mid(0), high = mid(0.9); assert.ok(high > low * 3, low + ' ' + high);
});
console.log(passed + ' tests passed');
