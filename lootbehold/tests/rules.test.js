/* Run with: node lootbehold/tests/rules.test.js */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), LEVELS = require('../js/levels.js'), bot = require('../tools/bot.js');
var n, i, g, ev, rand;
assert.strictEqual(LEVELS.length, 36);
// Every quest and expert quest can be won with all three hearts.
for (n = 1; n <= 36; n++) {
  var best = 0, o = { n: n, extra: n > 30 ? n - 30 : 0, seed: LEVELS[n - 1][0], hard: LEVELS[n - 1][1] }; rand = R.rng(9);
  for (i = 0; i < 400 && best < 3; i++) best = Math.max(best, bot.play(o, 5 + i % 40, rand).hearts);
  assert.strictEqual(best, 3, 'three hearts on quest ' + n);
}
// Every daily can be won, and is the same for everyone.
rand = R.rng(3);
for (i = 1; i <= 30; i++) { var won = false; for (n = 0; n < 60 && !won; n++) won = bot.play({ n: 0, daily: true, seed: i * 104729, hard: 1.25 }, 5 + n % 40, rand).won; assert(won, 'daily ' + i); }
assert.deepStrictEqual(R.create({ n: 0, daily: true, seed: 5 }).things, R.create({ n: 0, daily: true, seed: 5 }).things);

// A small pile with nothing on top of anything, against a monster that only hits.
function table(kinds, foe) {
  g = R.create({ n: 8, seed: 4 }); g.things = kinds.map(function (k, i) { return { id: i, z: i, x: i * 200, y: 0, rot: 0, kind: k, lock: 0, gone: false }; }); g.left = kinds.length + 9;
  g.foe = { id: 'slime', hp: 100, max: 100, every: 9, wait: 50, move: 0, moves: ['hit'], weak: -1, strong: -1, plate: false, burn: 0, froze: 0, lock: 'web' };
  for (var k in foe || {}) g.foe[k] = foe[k]; return g;
}
function take(list) { var out = []; list.forEach(function (i) { out = out.concat(R.pick(g, i) || []); }); return out; }
function has(ev, e) { return ev.some(function (o) { return o.e === e; }); }
table([0, 0, 0]); take([0, 1, 2]); assert.strictEqual(g.foe.hp, 88); assert.strictEqual(g.belt.length, 0);
table([0, 0, 0], { weak: 0 }); take([0, 1, 2]); assert.strictEqual(g.foe.hp, 76);
table([0, 0, 0, 2, 2, 2, 0, 0, 0], { plate: true }); take([0, 1, 2]); assert.strictEqual(g.foe.hp, 93); take([3, 4, 5]); assert(!g.foe.plate);
// The hit comes on the pick it says; a shield takes it, otherwise a heart goes.
table([6, 6, 6, 8, 9], { wait: 4 }); ev = take([0, 1, 2, 3]); assert(has(ev, 'block')); assert.strictEqual(g.hearts, 3); assert.strictEqual(g.shield, 0);
table([8, 9], { wait: 2 }); assert(!has(take([0]), 'ouch')); assert(has(take([1]), 'ouch')); assert.strictEqual(g.hearts, 2);
// Ice holds the monster still for four picks; a potion never gives more than three hearts.
table([4, 4, 4, 8, 9, 10, 11], { wait: 5 }); take([0, 1, 2]); n = g.foe.wait; take([3, 4, 5]); assert.strictEqual(g.foe.wait, n);
table([7, 7, 7]); g.hearts = 2; take([0, 1, 2]); assert.strictEqual(g.hearts, 3); table([7, 7, 7]); take([0, 1, 2]); assert.strictEqual(g.hearts, 3);
// A full belt spills three things back on the pile and costs a heart.
table([0, 1, 2, 3, 4, 5, 6]); ev = take([0, 1, 2, 3, 4, 5, 6]); assert(has(ev, 'spill')); assert.strictEqual(g.hearts, 2); assert.strictEqual(g.belt.length, 4); assert.strictEqual(g.things.filter(function (q) { return !q.gone; }).length, 3);
// A thief takes the newest thing, a web holds a thing for a while.
table([0, 1], { moves: ['steal'], wait: 2 }); take([0, 1]); assert.strictEqual(g.belt.length, 1); assert(!g.things[1].gone);
table([0, 1, 2]); g.things[1].lock = 2; assert.strictEqual(R.pick(g, 1), null); take([0, 2]); assert.strictEqual(R.why(g, g.things[1]), '');
console.log('Loot & Behold: ok');
