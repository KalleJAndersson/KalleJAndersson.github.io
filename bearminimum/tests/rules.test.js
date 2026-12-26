/* node bearminimum/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
// ground drawn by hand: b = a bear; below it every tile is a bear, so that nothing opens by itself down there
function ground(rows) { var g = R.newGame(1); R.row(g, 12); g.rows.forEach(function (r, y) { r.forEach(function (c, x) { c.item = ''; c.bear = rows[y] ? rows[y][x] === 'b' : true; }); }); return g; }
var A = ['........', '........', '..b.....', 'b..b..b.', '..b...b.'];

test('a number is the count of bears around it, and empty ground opens by itself', function () { var g = ground(A); assert.ok(R.dig(g, 4, 0)); assert.ok(g.rows[1][5].open); assert.strictEqual(g.rows[1][2].n, 1); assert.strictEqual(g.rows[2][1].n, 2); assert.ok(!g.rows[2][2].open); assert.ok(!g.rows[3][1].open); });
test('only tiles beside the tunnel can be dug', function () { var g = ground(A); assert.ok(!R.dig(g, 3, 5)); assert.ok(R.dig(g, 0, 0)); assert.ok(R.dig(g, 1, 3)); });
test('a tucked in bear makes the sack worth more, and Save keeps it', function () { var g = ground(A); R.dig(g, 4, 0); var s = g.sack; R.tuck(g, 2, 2); assert.strictEqual(g.mult, 2); assert.strictEqual(g.sack, s + 15); var n = R.sum(g); assert.strictEqual(R.save(g), n); assert.strictEqual(g.score, n); assert.strictEqual(g.mult, 1); assert.strictEqual(R.save(g), 0); });
test('a blanket on an empty tile is gone, but the tile is safe', function () { var g = ground(A); R.dig(g, 4, 0); R.tuck(g, 1, 3); assert.strictEqual(g.blankets, 1); assert.ok(g.rows[3][1].open); assert.strictEqual(g.hearts, 3); g.blankets = 0; assert.ok(!R.tuck(g, 2, 2)); });
test('a bear that wakes up empties the sack and costs a heart', function () { var g = ground(A); R.dig(g, 4, 0); R.dig(g, 2, 2); assert.strictEqual(g.hearts, 2); assert.strictEqual(R.sum(g), 0); assert.strictEqual(g.score, 0); R.dig(g, 0, 3); R.dig(g, 3, 3); assert.ok(g.over); assert.strictEqual(g.why, 'bear'); });
test('a tap on a finished number opens the rest around it', function () { var g = ground(['........', '........', '..b.....', 'b......b', '........']); R.dig(g, 4, 0); R.tuck(g, 2, 2); var was = g.rows[3][1].open; R.dig(g, 1, 1); assert.ok(g.rows[2].every(function (c) { return c.open || c.tuck; })); assert.ok(R.dig(g, 3, 2) || was || g.rows[3][3].open); });
test('the lamp ends the round and half of the sack is kept', function () { var g = ground(A); for (var i = 0; i < 600; i++) R.step(g, R.STEP); assert.strictEqual(g.oil, R.OIL, 'not lit before the first tile'); R.dig(g, 4, 0); g.oil = 0.01; var n = R.sum(g); R.step(g, 0.02); assert.ok(g.over); assert.strictEqual(g.score, Math.floor(n / 2)); });
test('the first tiles are always safe and get deeper light', function () { for (var s = 1; s < 60; s++) { var g = R.newGame(s); for (var x = 0; x < R.W; x++) assert.ok(!R.cell(g, x, 0).bear); for (x = 2; x < 6; x++) assert.ok(!R.cell(g, x, 1).bear); } });
test('the ground gets more crowded, never more than four bears in a row', function () { var a = 0, b = 0; for (var s = 1; s < 40; s++) { var g = R.newGame(s); R.row(g, 90); g.rows.forEach(function (r, y) { var n = r.filter(function (c) { return c.bear; }).length; assert.ok(n <= 4); if (y > 1 && y < 20) a += n; if (y > 70 && y < 89) b += n; }); } assert.ok(b > a * 1.3, a + ' ' + b); });
test('the same seed brings the same ground', function () { var a = round(5, round.WHO.good, 60), b = round(5, round.WHO.good, 60); assert.strictEqual(a.score, b.score); assert.strictEqual(a.deep, b.deep); });
test('every round ends, and thinking well and fast gives more', function () {
  function mid(who) { var a = []; for (var i = 1; i <= 9; i++) { var g = round(i, round.WHO[who], 1500); assert.ok(g.over, who + ' ' + i); a.push(g.score); } return a.sort(function (x, y) { return x - y; })[4]; }
  var low = mid('child'), some = mid('new'), high = mid('good'); assert.ok(some > low && high > some * 2, [low, some, high].join(' '));
});
console.log(passed + ' tests passed');
