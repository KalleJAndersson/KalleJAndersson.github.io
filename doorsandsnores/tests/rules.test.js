/* node doorsandsnores/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), run = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function next(g) { while (g.room.open) R.step(g, 0.05); }
function solve(g) { var n = 0; while (!g.room.open) { var id = R.answer(g); assert.ok(R.targets(g).some(function (t) { return t.id === id; }), 'can tap ' + id); R.tap(g, id); assert.ok(++n < 60); } return n; }
function until(type) { for (var s = 1; s < 60; s++) { var g = R.newGame(s); for (var i = 0; i < 6; i++) { if (R.lock(g).type === type) return g; solve(g); next(g); } } }

test('200 rooms can all be opened without a single noise, and what they say is true', function () {
  for (var s = 1; s <= 5; s++) { var g = R.newGame(s), seen = {}; for (var i = 0; i < 40; i++) {
    g.sleep = R.FULL; g.room.locks.forEach(function (k) {
      seen[k.type] = 1; if (k.type === 'count') k.what.forEach(function (w, q) { assert.strictEqual(g.room.critters.filter(function (c) { return c.kind === w; }).length, k.need[q]); });
      if (k.type === 'key') assert.ok(g.room.spots.some(function (p) { return p.id === k.at; })); if (k.type === 'order') { assert.strictEqual(k.seq.length, k.len); k.seq.forEach(function (c) { assert.ok(k.buttons.indexOf(c) >= 0); }); }
      if (k.type === 'dark') { assert.strictEqual(new Set(k.buttons).size, 6); k.marks.forEach(function (m) { assert.ok(k.need.indexOf(m.shape) >= 0); }); }
    }); assert.strictEqual(new Set(g.room.critters.map(function (c) { return c.x + ',' + c.y; })).size, g.room.critters.length); solve(g); next(g); } assert.strictEqual(g.noises, 0); assert.strictEqual(Object.keys(seen).length, 6); assert.ok(g.twos > 3); }
});
test('the first six doors teach one kind each', function () { var g = R.newGame(8), l = []; for (var i = 0; i < 6; i++) { l.push(g.room.locks.length + g.room.locks[0].type); solve(g); next(g); } assert.deepStrictEqual(l, ['1key', '1match', '1order', '1count', '1dark', '1shadow']); });
test('targets are large enough for a finger and never lie on top of each other', function () { for (var s = 1; s < 5; s++) { var g = R.newGame(s); for (var i = 0; i < 30; i++) { g.sleep = 50; var l = R.targets(g); l.forEach(function (a, n) { assert.ok(a.w * 3.6 >= 40 && a.h * 3.6 >= 36, a.id + ' ' + a.w + ' ' + a.h); l.forEach(function (b, m) { if (m > n) assert.ok(Math.abs(a.x - b.x) * 2 >= a.w + b.w - 0.01 || Math.abs(a.y - b.y) * 2 >= a.h + b.h - 0.01, a.id + ' ' + b.id); }); }); solve(g); next(g); } } });
test('a mistake costs sleep and the row of quiet doors, an empty thing only a second', function () { var g = until('match'), k = R.lock(g), s = g.sleep; assert.ok(g.clean > 0); R.tap(g, 'hook' + (k.keys.indexOf(k.shape) ? 0 : 1)); assert.strictEqual(g.sleep, s - 4); assert.strictEqual(g.clean, 0); solve(g); assert.strictEqual(g.clean, 0); g = until('key'); s = g.sleep; R.tap(g, g.room.spots.filter(function (p) { return p.id !== R.lock(g).at; })[0].id); assert.strictEqual(g.sleep, s - 1); assert.strictEqual(g.noises, 0); });
test('a wrong colour starts the order again', function () { var g = until('order'), k = R.lock(g); R.tap(g, R.answer(g)); assert.strictEqual(k.done, 1); R.tap(g, 'btn' + k.buttons.indexOf(k.seq[0])); assert.strictEqual(k.done, 0); });
test('the clock stands still while the guest walks through a door', function () { var g = R.newGame(1); solve(g); var s = g.sleep; R.step(g, 0.5); assert.strictEqual(g.sleep, s); });
test('every round ends, and quicker players get further', function () { function mid(a, b) { return [1, 2, 3, 4, 5, 6, 7].map(function (i) { var g = run(i, a, b, 900); assert.ok(g.over); return g.score; }).sort(function (x, y) { return x - y; })[3]; } assert.ok(mid(1, 0.03) > mid(2.2, 0.1) * 2); });
test('the same seed gives the same house', function () { assert.strictEqual(JSON.stringify(R.newGame(6).room), JSON.stringify(R.newGame(6).room)); assert.strictEqual(run(6, 1, 0.05, 60).score, run(6, 1, 0.05, 60).score); });
console.log(passed + ' tests passed');
