/* node hedgehogpinball/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(g, secs) { for (var i = 0; i < secs / R.STEP && !g.over; i++) R.step(g, R.STEP); }
function table(kind) { var g = R.newGame(1); g.animals = [{ kind: kind, x: 5, y: 9, home: 5, r: 0.76, need: 1, hits: 0, awake: false, hot: 0, bump: 0, dir: 1 }, { kind: 'frog', x: 2, y: 4, home: 2, r: 0.76, need: 9, hits: 0, awake: false, hot: 0, bump: 0, dir: 1 }]; g.lit = -1; g.carry = 1; R.let_go(g); return g; }
function wake(g) { g.t += 1; R.hit(g, g.animals[0], g.balls[0]); }

test('six different animals sleep in different places, and the same seed gives the same table', function () {
  for (var s = 1; s < 40; s++) { var g = R.newGame(s), k = {}, p = {}; g.animals.forEach(function (a) { k[a.kind] = p[a.x + ',' + a.y] = 1; }); assert.strictEqual(Object.keys(k).length, 6); assert.strictEqual(Object.keys(p).length, 6); assert.deepStrictEqual(g.animals, R.newGame(s).animals); }
});
test('a ball always fits between an animal and what is next to it', function () {
  R.SLOTS.forEach(function (a, i) { var r = 0.76 * 1.12, free = R.R * 2; assert.ok(a[0] - r - R.LEFT > free && R.RIGHT - a[0] - r > free, 'wall ' + a); R.SLOTS.forEach(function (b, j) { if (i !== j) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) - r - 0.76 > free, a + ' ' + b); }); R.SHROOMS.forEach(function (b) { assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) - r - 0.42 > free, a + ' shroom'); }); });
});
test('waking an animal raises the multiplier, losing a hedgehog resets it', function () {
  var g = table('fox'); wake(g); assert.ok(g.animals[0].awake); assert.strictEqual(g.mult, 2); assert.strictEqual(g.score, 200);
  g.safe = 0; g.dam = 0; g.balls[0].y = 19; run(g, 0.01); assert.strictEqual(g.left, 2); assert.strictEqual(g.mult, 1); assert.strictEqual(g.state, 'carry');
});
test('each animal changes the table', function () {
  var g = table('rabbit'); wake(g); assert.strictEqual(g.balls.length, 2);
  g = table('beaver'); wake(g); assert.ok(g.dam > 10);
  g = table('squirrel'); wake(g); assert.ok(g.acorns.length > 0);
  g = table('firefly'); wake(g); assert.ok(g.glow > 0);
  g = table('fox'); wake(g); g.balls[0].under = 9; run(g, 0.5); assert.notStrictEqual(g.animals[0].x, 5);
  g = table('mole'); wake(g); wake(g); assert.ok(g.balls[0].under > 0); run(g, 0.7); assert.ok(!(g.balls[0].under > 0));
  g = table('owl'); wake(g); g.safe = 0; g.balls[0].y = 19; run(g, 0.01); assert.strictEqual(g.left, 3); assert.strictEqual(g.state, 'carry');
});
test('all awake: a party, a hedgehog back and a harder night', function () {
  var g = table('fox'); g.left = 1; wake(g); g.animals[1].need = 1; g.t += 1; R.hit(g, g.animals[1], g.balls[0]); assert.strictEqual(g.state, 'party'); run(g, 3); assert.strictEqual(g.night, 2); assert.strictEqual(g.left, 2); assert.strictEqual(g.animals.length, 6); assert.ok(!R.awake(g));
});
test('a flipper sends the hedgehog all the way up', function () {
  var high = 99; for (var at = 0; at < 12; at++) { var g = table('fox'); g.animals = [g.animals[1]]; var b = g.balls[0]; b.x = 3.2 + at * 0.09; b.y = 13.9; b.vx = b.vy = 0; run(g, 0.12); R.press(g, 0, true); for (var i = 0; i < 400; i++) { R.step(g, R.STEP); high = Math.min(high, b.y); } } assert.ok(high < 4, 'highest ' + high);
});
test('every round ends, nobody gets stuck, and better timing gives more points', function () {
  function mid(s) { var a = []; for (var i = 1; i <= 16; i++) { var g = round(i * 7, s, 1500); assert.ok(g.over, 'seed ' + i * 7 + ' still going'); g.animals.forEach(function (o) { assert.ok(isFinite(o.x)); }); a.push(g.score); } return a.sort(function (x, y) { return x - y; })[8]; }
  var low = mid(0), high = mid(0.7); assert.ok(high > low * 2, low + ' ' + high);
});
console.log(passed + ' tests passed');
