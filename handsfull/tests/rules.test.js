/* Run with: node handsfull/tests/rules.test.js */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), LEVELS = require('../js/levels.js'), bot = require('../tools/bot.js');
var n, i, rand;
assert.strictEqual(LEVELS.length, 36);
for (n = 1; n <= 36; n++) {
  var o = { n: n, extra: n > 30 ? n - 30 : 0, seed: LEVELS[n - 1] }, g = R.create(o), count = {}, best = 0;
  g.things.forEach(function (q) { count[q.kind] = (count[q.kind] || 0) + 1; });
  Object.keys(count).forEach(function (k) { assert.strictEqual(count[k] % 3, 0, 'threes on level ' + n); });
  assert(R.free(g).length > 2, 'enough to start with on level ' + n);
  rand = R.rng(9); for (i = 0; i < 400 && best < 3; i++) best = Math.max(best, bot.play(o, 10 + i % 50, rand).hearts);      // three hearts = three stars
  assert.strictEqual(best, 3, 'three stars on level ' + n);
}
// The daily: the same for everyone, and it can be won.
for (i = 1; i <= 25; i++) { var d = { n: 0, daily: true, seed: i * 104729 }, won = false; rand = R.rng(3); for (n = 0; n < 60 && !won; n++) won = bot.play(d, 14, rand).won; assert(won, 'daily ' + i); }
assert.deepStrictEqual(R.create({ n: 0, daily: true, seed: 5 }).things, R.create({ n: 0, daily: true, seed: 5 }).things);
// A thing under another one can't be taken.
g = R.create({ n: 10, seed: LEVELS[9] }); var under = g.things.filter(function (q) { return R.covered(g, q); })[0];
assert(under); assert(R.why(g, under)); R.pick(g, under.id); assert.strictEqual(g.tray.length, 0);
console.log('Hands Full: ok');
