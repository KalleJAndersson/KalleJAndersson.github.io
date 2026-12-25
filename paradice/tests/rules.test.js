/* node paradice/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function put(g, i, dice) { R.roll(g); g.dice.forEach(function (d, k) { d.v = dice[k]; }); return R.build(g, i); }
function only(g, kind) { R.me(g).plots.forEach(function (p) { p.kind = kind; }); return g; }

test('what each kind of roll is worth', function () {
  [['any', [1, 2, 3, 4, 6], 16], ['low', [1, 2, 2, 2, 3], 25], ['low', [1, 2, 2, 3, 3], 0], ['high', [6, 6, 5, 4, 1], 25], ['high', [6, 6, 5, 3, 1], 0], ['pairs', [2, 2, 5, 5, 1], 20], ['pairs', [3, 3, 3, 3, 1], 20], ['pairs', [2, 2, 2, 5, 1], 0], ['three', [4, 4, 4, 1, 2], 25], ['four', [4, 4, 4, 4, 2], 48], ['full', [2, 2, 3, 3, 3], 35], ['full', [2, 2, 3, 3, 1], 0], ['full', [6, 6, 6, 6, 1], 0], ['run4', [2, 3, 4, 5, 5], 30], ['run4', [1, 2, 3, 5, 6], 0], ['run5', [6, 2, 4, 3, 5], 45], ['five', [6, 6, 6, 6, 6], 80], ['five', [6, 6, 6, 6, 5], 0]]
    .forEach(function (t) { assert.strictEqual(R.value(t[0], t[1]), t[2], t[0] + ' ' + t[1]); });
});
test('neighbours: the middle has six, a corner three, both ways', function () { assert.strictEqual(R.NEXT[4].length, 6); assert.strictEqual(R.NEXT[0].length, 3); R.NEXT.forEach(function (l, i) { l.forEach(function (j) { assert.ok(R.NEXT[j].indexOf(i) >= 0); }); }); });
test('a finished neighbour adds a quarter, a goat adds nothing', function () {
  var g = only(R.newGame(1), 'any'); assert.strictEqual(put(g, 4, [4, 4, 4, 4, 4]).points, 20); assert.strictEqual(put(g, 5, [4, 4, 4, 4, 4]).points, 25); R.me(g).plots[0].kind = 'five'; assert.strictEqual(put(g, 0, [1, 2, 3, 4, 6]).points, 0); assert.ok(R.me(g).plots[0].goat); assert.strictEqual(put(g, 1, [4, 4, 4, 4, 4]).points, 30); assert.strictEqual(R.build(g, 1), null);
});
test('three throws a day, kept dice stay', function () { var g = R.newGame(5); assert.strictEqual(R.build(g, 0), null); R.roll(g); var v = g.dice[2].v; R.keep(g, 2); assert.deepStrictEqual(R.roll(g), [0, 1, 3, 4]); assert.strictEqual(g.dice[2].v, v); R.roll(g); assert.strictEqual(R.roll(g), null); });
test('a wish turns a die up by one, a six becomes a one; unused wishes pay at the end', function () {
  var g = only(R.newGame(5), 'any'); R.roll(g); g.dice[0].v = 6; assert.ok(R.wish(g, 0)); assert.strictEqual(g.dice[0].v, 1); assert.strictEqual(R.me(g).wishes, R.WISHES - 1); g.throws = 0; for (var i = 0; i < 10; i++) put(g, i, [1, 1, 1, 1, 1]); assert.ok(g.over); assert.strictEqual(g.players[0].bonus, (R.WISHES - 1) * R.WISH);
});
test('two players: same plots and same luck, turn by turn', function () {
  var g = R.newGame(9, 2), a, b; assert.deepStrictEqual(g.players[0].plots, g.players[1].plots); R.roll(g); a = R.values(g); R.build(g, 0); assert.strictEqual(g.turn, 1); assert.strictEqual(g.day, 1); R.roll(g); b = R.values(g); assert.deepStrictEqual(a, b); R.build(g, 0); assert.strictEqual(g.turn, 0); assert.strictEqual(g.day, 2);
});
test('the dice are fair', function () { var n = [0, 0, 0, 0, 0, 0, 0]; for (var s = 1; s <= 2000; s++) for (var d = 0; d < 5; d++) for (var t = 1; t <= 3; t++) n[R.face(s * 7717, 1 + s % 10, t, d)]++; for (var i = 1; i <= 6; i++) assert.ok(Math.abs(n[i] / 5000 - 1) < 0.05, i + ': ' + n[i]); });
test('the thinking player beats the greedy one', function () { var a = 0, b = 0; for (var i = 1; i <= 10; i++) { a += round(i, 1).score; b += round(i, 'greedy').score; } assert.ok(a > b * 1.25, a + ' ' + b); });
console.log(passed + ' tests passed');
