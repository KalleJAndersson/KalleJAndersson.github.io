/* node congatulations/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(g, secs, stop) { for (var i = 0; i < secs / R.STEP && !g.over && !(stop && stop()); i++) R.step(g, R.STEP); }
// an empty floor with a line of these kinds behind the leader
function floor(kinds) { var g = R.newGame(1); g.guests = [{ x: 0, y: 0, kind: 0, t: 0 }]; g.line = [{ x: 5, y: 5, px: 5, py: 5 }]; (kinds || []).forEach(function (k, i) { g.line.push({ x: 5, y: 6 + i, px: 5, py: 6 + i, kind: k }); }); return g; }

test('a guest further back is worth more, a friend of the same kind double, a star three times', function () {
  assert.strictEqual(R.pot(floor([0, 1, 2])), 60); assert.strictEqual(R.pot(floor([0, 0, 1])), 80); var g = floor([0, 1]); g.line[2].star = true; assert.strictEqual(R.pot(g), 70);
});
test('walking onto a guest makes the line longer, and a new guest comes', function () { var g = floor(); g.guests = [{ x: 5, y: 4, kind: 2, t: 0 }]; run(g, 1); assert.strictEqual(g.line.length, 2); assert.strictEqual(g.line[1].kind, 2); assert.ok(g.guests.length >= 1); });
test('a line can not turn on the spot, the leader alone can', function () { var g = floor([0, 1]); R.turn(g, 2); assert.strictEqual(g.queue.length, 0); g = floor(); R.turn(g, 2); run(g, 0.5); assert.ok(g.line[0].y > 5); });
test('a turn a bit too early is kept until it is possible', function () { var g = floor(); g.tables = [{ x: 6, y: 5, t: 0 }]; R.turn(g, 1); run(g, 0.6); assert.ok(g.line[0].x > 5 && g.line[0].y === 4, JSON.stringify(g.line[0])); });
test('there is a moment to turn away from a wall', function () { var g = floor(); run(g, 5, function () { return g.wait > 0; }); assert.strictEqual(g.line[0].y, 0); run(g, 0.1); R.turn(g, 1); run(g, 0.5); assert.strictEqual(g.hearts, 3); assert.ok(g.line[0].x > 5); });
test('a crash costs a heart and the line, the third ends the round', function () { var g = floor([0, 1]); run(g, 3, function () { return g.hearts < 3; }); assert.strictEqual(g.hearts, 2); assert.strictEqual(g.line.length, 1); assert.strictEqual(g.score, 0); g.hearts = 1; g.dir = 0; run(g, 20); assert.ok(g.over); });
test('the taxi comes when the line is long enough, and gives the points', function () {
  var g = floor([0, 1, 2]); g.guests = [{ x: 5, y: 4, kind: 0, t: 0 }]; run(g, 0.8); assert.ok(g.taxi, 'taxi'); g.taxi = { x: 5, y: -1, t: 1 }; g.guests = [{ x: 0, y: 12, kind: 0, t: 0 }]; var pot = R.pot(g); run(g, 4, function () { return g.cabs; });
  assert.strictEqual(g.cabs, 1); assert.strictEqual(g.score, pot); assert.strictEqual(g.line.length, 1); assert.ok(!g.taxi); run(g, 0.5); assert.strictEqual(g.hearts, 3);
});
test('tables never stand by the wall or side by side', function () { for (var s = 1; s < 20; s++) { var g = R.newGame(s); for (var i = 0; i < 6; i++) R.table(g); g.tables.forEach(function (a) { assert.ok(a.x > 1 && a.y > 1 && a.x < R.W - 2 && a.y < R.H - 2); g.tables.forEach(function (b) { assert.ok(a === b || Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= 2); }); }); } });
test('the same seed brings the same party', function () { var a = round(4, 0.9, 9, 60), b = round(4, 0.9, 9, 60); assert.strictEqual(a.score, b.score); assert.strictEqual(a.longest, b.longest); });
test('rounds end, looking up in time gives more, and a long line pays', function () {
  function mid(s, stop) { var a = []; for (var i = 1; i <= 11; i++) a.push(round(i, s, stop, 400)); a.sort(function (x, y) { return x.score - y.score; }); return a[5].score; }
  var low = mid(0.7, 9), high = mid(0.92, 9), brave = mid(0.92, 15); assert.ok(high > low * 1.5, low + ' ' + high); assert.ok(brave > high, high + ' ' + brave); for (var i = 1; i < 8; i++) assert.ok(round(i, 0.8, 9, 900).over);
});
console.log(passed + ' tests passed');
