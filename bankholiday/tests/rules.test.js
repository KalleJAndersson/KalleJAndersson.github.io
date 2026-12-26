/* node bankholiday/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
var K = {}; R.KINDS.forEach(function (k, i) { K[k.name] = i; });
function bag(id, kind, x, y, rot) { return { id: id, kind: K[kind], rot: rot || 0, look: 0, x: x, y: y, ox: 0, oy: 0 }; }
function hold(bags, now) { var g = R.newGame(1); g.bags = bags; g.id = 50; g.now = now; g.left = 9; g.m = R.grid(bags); g.events = []; return g; }
function run(g, stop) { for (var i = 0; i < 1200 && !stop(); i++) R.step(g, R.STEP); }

test('every bag takes as many places whichever way it lies, and four turns bring it back', function () { R.SHAPES.forEach(function (s, i) { s.forEach(function (q) { assert.strictEqual(q.c.length, s[0].c.length); assert.strictEqual(q.w * q.h, s[0].w * s[0].h, R.KINDS[i].name); }); }); });
test('the lower corners of the hold are cut off', function () { assert.ok(!R.hull(0, R.H - 1) && !R.hull(R.W - 1, R.H - 1) && R.hull(1, R.H - 1) && R.hull(0, R.H - 2)); });
test('a full shelf takes every bag that touches it, whole', function () {
  var g = hold([bag(1, 'family', 1, 11), bag(2, 'cabin', 4, 11), bag(3, 'ball', 5, 12)], bag(4, 'cabin', 6, 0)); R.drop(g); run(g, function () { return g.now; });
  assert.strictEqual(g.bags.length, 0); assert.strictEqual(g.shelves, 1); assert.strictEqual(g.score, 11 * 10 + 11);
});
test('bags above a shelf that left fall down', function () { var g = hold([bag(1, 'family', 1, 11), bag(2, 'cabin', 4, 11), bag(3, 'ball', 5, 12), bag(5, 'ball', 2, 10)], bag(4, 'cabin', 6, 0)); R.drop(g); run(g, function () { return g.now; }); assert.strictEqual(g.bags.length, 1); assert.strictEqual(g.bags[0].y, 12); });
test('a tilt slides every bag to one side, then down', function () { var g = hold([bag(1, 'ball', 1, 12), bag(2, 'trunk', 3, 11)], bag(3, 'ball', 6, 0)); g.left = 1; g.dir = 1; R.drop(g); run(g, function () { return g.now; }); var x = {}; g.bags.forEach(function (b) { x[b.id] = b.x; }); assert.deepStrictEqual(x, { 1: 3, 2: 4, 3: 6 }); assert.ok(g.left >= 4); });
test('a shelf filled by a tilt counts three times', function () {      // the hold of the film in game.js
  var names = [0, 1, 2, 3, 4, 5, 6], g = hold([[1, 1, 11, 0], [2, 5, 11, 3], [4, 3, 11, 2], [1, 6, 10, 3], [5, 6, 7, 1], [5, 3, 8, 1], [5, 0, 9, 0], [4, 1, 7, 0]].map(function (q, i) { return bag(i + 1, R.KINDS[names[q[0]]].name, q[1], q[2], q[3]); }), bag(20, 'giraffe', 5, 0, 1));
  g.left = 1; g.dir = -1; R.drop(g); run(g, function () { return g.now; }); var cells = g.bestBank / 60; assert.strictEqual(g.shelves, 2); assert.strictEqual(cells, 32); assert.strictEqual(g.bags.length, 2);
});
test('bags never lie on each other or outside the hull, whatever happens', function () {
  for (var s = 1; s < 12; s++) { var g = R.newGame(s), r = R.rng(s); for (var i = 0; i < 7000 && !g.over; i++) { R.bot(g, 0.4, 5, r); R.step(g, R.STEP); g.events.length = 0; if (i % 7) continue; var seen = {}; g.bags.forEach(function (b) { R.shape(b).c.forEach(function (q) { var x = b.x + q[0], y = b.y + q[1], k = x + ',' + y; assert.ok(R.hull(x, y), 'outside ' + k); assert.ok(!seen[k], 'twice ' + k); seen[k] = 1; }); }); } }
});
test('a bag can be turned beside a wall', function () { var g = hold([], bag(1, 'board', 7, 3)); assert.ok(R.turn(g)); assert.ok(g.now.x + R.shape(g.now).w <= R.W); });
test('the same seed brings the same flight', function () { var a = round(4, 0.7, 4, 60), b = round(4, 0.7, 4, 60); assert.strictEqual(a.score, b.score); });
test('rounds end, and better players get more', function () { function mid(sh, h) { return [1, 2, 3, 4, 5].map(function (s) { var g = round(s, sh, h, 900); assert.ok(g.over); return g.score; }).sort(function (a, b) { return a - b; })[2]; } var low = mid(0.2, 2), high = mid(0.9, 5); assert.ok(high > low * 1.6, low + ' ' + high); });
console.log(passed + ' tests passed');
