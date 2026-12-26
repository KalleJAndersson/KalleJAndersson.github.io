// Run with: node shared/tests/battle.test.js
'use strict';
var assert = require('assert'), B = require('../battle.js');
var passed = 0;
function test(name, f) { f(); passed++; console.log('ok - ' + name); }
var g = function (f) { return { folder: f }; };
var on = { code: 'C', phase: 'on', us: 'b', playing: true, a: { name: 'Foxes' }, b: { name: 'Us' }, start: 1000, end: 100000, games: [g('x'), g('y')], extra: null };

test('only battles that are going on are kept, and the rounds not sent yet stay', function () {
  var s = B.digest({ now: 5000, squads: [{ battles: [on, Object.assign({}, on, { phase: 'over' }), Object.assign({}, on, { us: '' })] }] }, { wait: [1] }, 3000);
  assert.deepStrictEqual(s, { skew: 2000, wait: [1], at: 3000, battles: [{ code: 'C', phase: 'on', us: 'b', foe: 'Foxes', start: 1000, end: 100000, games: ['x', 'y'], playing: true }] });
});
test('a round belongs to a battle in one of its games, between the start and the end', function () {
  var s = B.digest({ now: 0, squads: [{ battles: [on] }] }, null, 0);
  assert.ok(B.live(s, 'x', 1000) && !B.live(s, 'x', 999) && !B.live(s, 'x', 100000) && !B.live(s, 'z', 2000));
  s.battles[0].playing = false;
  assert.ok(!B.live(s, 'x', 2000), 'came to the squad after it began');
});
test('after a tie only the surprise game counts, with its own clock', function () {
  var s = B.digest({ now: 0, squads: [{ battles: [Object.assign({}, on, { phase: 'on2', extra: { start: 200000, end: 500000, game: g('z') } })] }] }, null, 0);
  assert.ok(B.live(s, 'z', 200001) && !B.live(s, 'x', 200001));
});
test('it asks again right after a start or an end, and never without a battle', function () {
  assert.strictEqual(B.askIn({ battles: [] }, 0), 0);
  assert.strictEqual(B.askIn({ battles: [{ start: 5000, end: 9000, games: [] }] }, 0), 6000);
  assert.strictEqual(B.askIn({ battles: [{ start: 1, end: 9000, games: ['x'] }] }, 4000), 6000);
});
test('how the squads stand after a round', function () {
  var side = function (n) { return { avg: n }; };
  assert.strictEqual(B.standing({ a: side(null), b: side(5), lead: 'b' }, 'a'), 'One more from your squad has to play this one.');
  assert.strictEqual(B.standing({ a: side(7), b: side(5), lead: 'a' }, 'b'), 'Your squad is behind 5 to 7.');
  assert.strictEqual(B.standing({ a: side(5), b: side(5), lead: '' }, 'b'), 'All square at 5.');
  assert.deepStrictEqual([B.points(52814), B.points(1.2e6), B.points(74.5), B.points(null), B.left(34 * 60e3), B.left(45e3)], ['52,814', '1.2M', '74.5', '–', '34 min', '45 s']);
});
console.log(passed + ' tests passed');
