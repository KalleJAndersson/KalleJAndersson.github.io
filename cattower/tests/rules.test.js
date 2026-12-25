/* node cattower/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(g, secs) { for (var i = 0; i < secs / R.STEP && !g.over; i++) R.step(g, R.STEP); }
// drops a cat of a kind `off` to the side of the middle of the top one
function put(g, kind, off, dir) { while (g.falling || g.pause || g.t < g.ready) R.step(g, R.STEP); var top = g.cats[g.cats.length - 1]; g.held = { kind: kind, dir: dir || 1, look: 0 }; assert.ok(R.drop(g)); g.lean = g.leanV = 0; g.falling.x = (top ? top.x : 0) + (off || 0); while (g.falling) { g.lean = g.leanV = 0; R.step(g, R.STEP); } return g.cats[g.cats.length - 1]; }

test('landing in the middle purrs and is worth more each time', function () {
  var g = R.newGame(1), a = put(g, 'sleepy', 0), b = put(g, 'sleepy', 0.05); assert.strictEqual(g.streak, 2); assert.strictEqual(b.x, a.x); assert.strictEqual(a.pts, 15); assert.strictEqual(b.pts, 40); put(g, 'sleepy', 0.4); assert.strictEqual(g.streak, 0);
});
test('points are only safe after save, and only from a certain height', function () {
  var g = R.newGame(1); for (var i = 0; i < 4; i++) put(g, 'sleepy', 0); run(g, 0.5); assert.ok(!R.save(g)); put(g, 'sleepy', 0); run(g, 0.4); var p = R.pot(g); assert.strictEqual(g.score, 0); assert.ok(R.save(g)); assert.strictEqual(g.score, p); assert.strictEqual(g.tower, 2); run(g, 2); assert.strictEqual(g.cats.length, 0); assert.ok(R.goal(g) > 5);
});
test('a cat that misses costs a bowl of milk, the tower stays', function () { var g = R.newGame(1); put(g, 'sleepy', 0); put(g, 'sleepy', 0); put(g, 'sleepy', 2.4); assert.strictEqual(g.left, 2); assert.strictEqual(g.cats.length, 2); });
test('a pile that leans out too far tips over', function () { var g = R.newGame(1); [0, 0.55, 0.55, 0.55, 0.55].forEach(function (x) { if (g.left === 3) put(g, 'sleepy', x); }); run(g, 2); assert.ok(g.left < 3); });
test('moods: cuddle to the middle, stretch to one side, push the one below', function () {
  var g = R.newGame(1); put(g, 'sleepy', 0); var c = put(g, 'cuddle', 0.5); run(g, 2); assert.ok(Math.abs(c.x) < 0.2, 'cuddle ' + c.x);
  g = R.newGame(1); put(g, 'sleepy', 0); c = put(g, 'stretch', 0, -1); run(g, 2); assert.ok(c.mx < -0.4);
  g = R.newGame(1); put(g, 'sleepy', 0); var b = put(g, 'sleepy', 0); put(g, 'push', 0, 1); run(g, 2); assert.ok(b.x > 0.3);
  g = R.newGame(1); put(g, 'sleepy', 0); b = put(g, 'cuddle', 0); put(g, 'push', 0, 1); run(g, 2); assert.ok(Math.abs(b.x) < 0.01, 'a cuddler stays put');
});
test('a tower of ' + R.LIFE + ' cats gives a bowl of milk back', function () { var g = R.newGame(1); g.left = 1; for (var i = 0; i < R.LIFE; i++) put(g, 'sleepy', 0); run(g, 0.4); assert.ok(R.save(g)); assert.strictEqual(g.left, 2); });
test('the last fall ends the round and half of what still stands is kept', function () { var g = R.newGame(1); g.left = 1; put(g, 'sleepy', 0); put(g, 'sleepy', 0); var p = R.pot(g); put(g, 'sleepy', 2.4); assert.ok(g.over); assert.strictEqual(g.score, Math.floor(p / 2)); });
test('the same seed brings the same cats', function () { var a = round(4, 0.6, 12, 200), b = round(4, 0.6, 12, 200); assert.strictEqual(a.score, b.score); });
test('every round ends, better aim gives more, and building high pays', function () {
  function mid(s, stop) { var a = []; for (var i = 1; i <= 12; i++) { var g = round(i, s, stop, 3000); assert.ok(g.over, 'seed ' + i); a.push(g.score); } return a.sort(function (x, y) { return x - y; })[6]; }
  var low = mid(0.01, 16), high = mid(0.7, 16), shy = mid(0.7, 0); assert.ok(high > low * 4, low + ' ' + high); assert.ok(high > shy, shy + ' ' + high);
});
console.log(passed + ' tests passed');
