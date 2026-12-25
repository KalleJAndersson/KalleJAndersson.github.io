/* node icetomeetyou/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), run = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function go(g, secs) { for (var i = 0; i < secs / R.STEP && !g.over; i++) R.step(g, R.STEP); }
// a wall of only these blocks, and one ball on its way up under the first
function sea(blocks) { var g = R.newGame(1); g.blocks = blocks.map(function (b, i) { return { id: 1000 + i, x: b[0], y: b[1], s: 1, kind: b[2], hits: R.KINDS[b[2]], full: R.KINDS[b[2]] }; }); g.blocks.push({ id: 1, x: 7, y: -1, s: 1, kind: 'snow', hits: 1, full: 1 }); g.still = 99; g.balls = [{ id: 5, x: blocks[0][0] + 0.5, y: blocks[0][1] + 2, vx: 0, vy: -8 }]; return g; }
function has(g, id) { return g.blocks.some(function (b) { return b.id === id; }); }

test('snow breaks at once, ice at the second hit', function () { var g = sea([[3, 4, 'snow']]); go(g, 0.4); assert.ok(!has(g, 1000)); assert.ok(g.score > 0); g = sea([[3, 4, 'ice']]); go(g, 0.4); assert.ok(has(g, 1000)); assert.strictEqual(g.blocks[0].hits, 1); });
test('a freed animal comes aboard: wider boat, more points', function () { var g = sea([[3, 4, 'hare']]), w = R.width(g), m = R.mult(g); go(g, 0.4); assert.strictEqual(g.falls.length, 1); g.want = 3.5; go(g, 4); assert.strictEqual(g.crew.length, 4); assert.ok(R.width(g) > w); assert.strictEqual(R.mult(g), m + 1); });
test('a missed animal swims away and costs nothing', function () { var g = sea([[0, 4, 'hare']]); g.want = 7; go(g, 0.4); g.balls = [{ id: 9, x: 7, y: 2, vx: 0, vy: 0, held: true }]; g.wait = 99; go(g, 4); assert.strictEqual(g.crew.length, 3); assert.ok(g.events.some(function (e) { return e.type === 'splash'; })); });
test('a present takes its neighbours with it', function () { var g = sea([[3, 4, 'box'], [2, 4, 'snow'], [4, 4, 'snow'], [3, 3, 'snow'], [6, 4, 'snow']]); go(g, 0.4); [1000, 1001, 1002, 1003].forEach(function (i) { assert.ok(!has(g, i)); }); assert.ok(has(g, 1004)); });
test('a lost ball costs a passenger, but not while another is in play', function () { var g = sea([[3, 4, 'snow']]); g.balls = [{ id: 1, x: 0.5, y: 13.5, vx: 0, vy: 8 }, { id: 2, x: 7.5, y: 5, vx: 0, vy: -8 }]; g.want = 4; go(g, 0.4); assert.strictEqual(g.crew.length, 3); assert.strictEqual(g.balls.length, 1); g.balls[0].x = 0.4; g.balls[0].y = 13.5; g.balls[0].vy = 8; go(g, 0.4); assert.strictEqual(g.crew.length, 2); });
test('a wall that comes too low costs one passenger only', function () { var g = sea([[3, 4, 'snow'], [5, 4, 'snow']]); g.balls = [{ id: 9, x: 4, y: 12, held: true, vx: 0, vy: 0 }]; g.wait = 99; g.still = 0; g.down = R.LINE - 5.001; go(g, 0.5); assert.strictEqual(g.crew.length, 2); assert.ok(R.lowest(g) < R.LINE - 1); });
test('the last passenger ends the round', function () { var g = sea([[3, 4, 'snow']]); g.crew = ['chick']; g.balls = [{ id: 1, x: 0.4, y: 13.6, vx: 0, vy: 8 }]; g.want = 6; go(g, 1); assert.ok(g.over); });
test('the wall never runs out, and every round ends sooner or later', function () { for (var i = 1; i <= 4; i++) { var g = run(i, 0.05, 1.4, 900); assert.ok(g.over, 'seed ' + i); assert.ok(g.blocks.length > 0); } });
test('better players get more', function () { function mid(q, o) { return [1, 2, 3, 4, 5].map(function (i) { return run(i, q, o, 240).score; }).sort(function (a, b) { return a - b; })[2]; } var low = mid(0.03, 1.8), high = mid(0.2, 0.5); assert.ok(high > low * 2, low + ' ' + high); });
test('the same seed gives the same wall', function () { assert.deepStrictEqual(R.newGame(4).blocks, R.newGame(4).blocks); });
console.log(passed + ' tests passed');
