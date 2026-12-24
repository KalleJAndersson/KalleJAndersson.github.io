/* Run with: node boobreakfast/tests/rules.test.js */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), LEVELS = require('../js/levels.js'), bot = require('../tools/bot.js');
var n, i;
assert.strictEqual(LEVELS.length, 36);
LEVELS.forEach(function (l, i) { assert(l[0] > l[2] && l[2] > l[1] && l[1] > 0, 'star lines of night ' + (i + 1)); });

// Every night and expert night can be won with three stars.
for (n = 1; n <= 36; n++) {
  var o = { n: n, extra: n > 30 ? n - 30 : 0, seed: n * 7919 + 13 }, best = Math.max(R.stars(bot.play(o, true)), R.stars(bot.play(o, false)));
  assert.strictEqual(best, 3, 'three stars on night ' + n);
}
// The daily is the same for everyone, and can be won on many different days.
for (i = 1; i <= 25; i++) assert(bot.play({ n: 0, daily: true, seed: i * 104729 }, true).won || bot.play({ n: 0, daily: true, seed: i * 104729 }, false).won, 'daily ' + i);
assert.deepStrictEqual(R.create({ n: 0, daily: true, seed: 5 }).cells, R.create({ n: 0, daily: true, seed: 5 }).cells);

// The domino: a merged thing that lands next to its twin merges by itself, and gives a moon back.
var g = R.create({ n: 1, seed: 1 }); for (i = 0; i < 42; i++) g.cells[i] = null;
function thing(t) { return { k: 'item', c: 0, t: t, id: 900 + i++ }; }
g.cells[20] = thing(1); g.cells[21] = thing(1); g.cells[22] = thing(2);
assert.deepStrictEqual(R.preview(g, 20, 21), [21, 22]);
assert.strictEqual(R.move(g, 20, 21), 'merge');
var moon = g.moon; assert.strictEqual(R.react(g, 21), 22); assert.strictEqual(g.cells[22].t, 3); assert.strictEqual(g.cells[21], null); assert.strictEqual(g.moon, moon + 1);
assert.strictEqual(R.react(g, 22), -1);
console.log('Boo & Breakfast: ok');
