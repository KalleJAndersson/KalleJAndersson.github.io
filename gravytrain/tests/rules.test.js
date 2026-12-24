/* Run with: node gravytrain/tests/rules.test.js */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), bot = require('../tools/bot.js');
var n, i, g;
function trip(n) { return { n: n, extra: n > 30 ? n - 30 : 0, seed: n * 7919 + 13 }; }
// Nobody has to go hungry: a quick player can feed everyone on every trip.
for (n = 1; n <= 36; n++) {
  var best = 0;
  [0.3, 0.35, 0.4, 0.45, 0.5].forEach(function (p) { g = bot.play(trip(n), p); if (g.won) best = Math.max(best, g.hearts); });
  assert.strictEqual(best, 3, 'three stars on trip ' + n);
}
// A calm player gets through the first ten.
for (n = 1; n <= 10; n++) assert(bot.play(trip(n), 0.9).won, 'calm player, trip ' + n);
for (i = 1; i <= 25; i++) assert(bot.play({ n: 0, daily: true, seed: i * 104729 }, 0.4).won, 'daily ' + i);
assert.deepStrictEqual(R.create({ n: 0, daily: true, seed: 5 }).line, R.create({ n: 0, daily: true, seed: 5 }).line);
// A curve moves every plate one step, and the one at the end falls.
g = R.create(trip(7)); var a = { id: 1, main: 'sausage', sides: [] }, b = { id: 2, main: '', sides: ['mash'] };
g.plates = [null, a, null, b]; R.slide(g, 1);
assert.deepStrictEqual(g.plates, [null, null, a, null]); assert.strictEqual(g.broken, 1);
// Left in the pan too long, it burns.
g = R.create(trip(1)); var m = R.MAINS.sausage; R.cook(g, 'sausage'); assert.strictEqual(R.heat(g.pans[0]), 'raw'); g.pans[0].t = m.cook + 0.1; assert.strictEqual(R.heat(g.pans[0]), 'done'); g.pans[0].t = m.cook + m.keep + 0.1; assert.strictEqual(R.heat(g.pans[0]), 'burnt');
// The gravy needs five quick servings.
g.gravy = R.SWEETS - 1; assert.strictEqual(R.pour(g), false); g.gravy = R.SWEETS; assert.strictEqual(R.pour(g), true); assert.strictEqual(g.gravy, 0);
console.log('The Gravy Train: ok');
