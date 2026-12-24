/* Run with: node greaseglory/tests/rules.test.js */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), LEVELS = require('../js/levels.js'), bot = require('../tools/bot.js');
var n, i, g, s;
assert.strictEqual(LEVELS.length, 36);
// Every job and expert job can be done with three stars.
for (n = 1; n <= 36; n++) {
  var l = LEVELS[n - 1], best = 0; assert(l[0] > l[2] && l[2] > l[1] && l[1] > 0, 'star lines of job ' + n);
  for (i = 1; i <= 3; i++) best = Math.max(best, R.stars(bot.play({ n: n, extra: n > 30 ? n - 30 : 0, seed: n * 7919 + 13, fuel: l[0], s2: l[1], s3: l[2] }, i)));
  assert.strictEqual(best, 3, 'three stars on job ' + n);
}
for (i = 1; i <= 25; i++) assert([1, 2, 3].some(function (d) { return bot.play({ n: 0, daily: true, seed: i * 104729, fuel: 90 }, d).won; }), 'daily ' + i);
assert.deepStrictEqual(R.create({ n: 0, daily: true, seed: 5 }).cells, R.create({ n: 0, daily: true, seed: 5 }).cells);

function empty(o) { g = R.create(o || { n: 8, seed: 1, fuel: 50 }); for (var i = 0; i < 25; i++) g.cells[i] = null; g.need = [{ c: 3, t: 5, done: false }]; g.next = { c: 3, t: 1 }; return g; }
function part(c, t, rust) { return { k: 'part', c: c, t: t, rust: rust, id: 900 + Math.floor(Math.random() * 1e6) }; }
// A part merges once per swipe: 1 1 2 to the left gives 2 2, not 3.
empty(); g.cells[0] = part(0, 1); g.cells[1] = part(0, 1); g.cells[2] = part(0, 2); R.swipe(g, 'left');
assert.strictEqual(g.cells[0].t, 2); assert.strictEqual(g.cells[1].t, 2); assert.strictEqual(g.fuel, 49);
// Rust does not slide, and comes loose when the same part is slid into it.
empty(); g.cells[2] = part(0, 2, true); g.cells[4] = part(0, 2); R.swipe(g, 'left'); assert.strictEqual(g.cells[2].t, 3); assert(!g.cells[2].rust);
// The vice stops parts, and never moves.
empty(); g.cells[12] = { k: 'vice', id: 1 }; g.cells[14] = part(1, 1); R.swipe(g, 'left'); assert.strictEqual(g.cells[12].k, 'vice'); assert.strictEqual(g.cells[13].c, 1);
// Tape goes with anything, three merges give a roll, and a hen next to a merge leaves a swipe behind.
empty(); g.cells[0] = { k: 'tape', id: 2 }; g.cells[1] = part(2, 3); R.swipe(g, 'left'); assert.strictEqual(g.cells[0].t, 4);
empty(); [0, 5, 10].forEach(function (y) { g.cells[y] = part(0, 1); g.cells[y + 1] = part(0, 1); }); s = R.swipe(g, 'left'); assert(s.tape >= 0); assert.strictEqual(g.cells[s.tape].k, 'tape');
empty(); g.cells[0] = part(0, 1); g.cells[1] = part(0, 1); g.cells[5] = { k: 'hen', id: 3 }; s = R.swipe(g, 'left'); assert.strictEqual(s.hens.length, 1); assert.strictEqual(g.fuel, 50);
// The car takes the part it needs at once; a swipe that moves nothing costs nothing.
empty(); g.need = [{ c: 0, t: 2, done: false }, { c: 3, t: 5, done: false }]; g.cells[0] = part(0, 1); g.cells[1] = part(0, 1); s = R.swipe(g, 'left'); assert.strictEqual(s.taken.length, 1); assert.strictEqual(g.done, 1); assert(!g.over);
empty(); g.cells[0] = part(0, 1); assert.strictEqual(R.swipe(g, 'left'), null); assert.strictEqual(g.fuel, 50);
console.log('Grease & Glory: ok');
