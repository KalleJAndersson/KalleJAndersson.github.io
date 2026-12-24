/* Run with: node outtolaunch/tests/rules.test.js */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), LEVELS = require('../js/levels.js'), bot = require('../tools/bot.js');
var n, i, g, q, ev;
assert.strictEqual(LEVELS.length, 36);
// A quick player keeps every heart on every shift and expert shift, and on the shift of the day.
for (n = 1; n <= 36; n++) assert.strictEqual(bot.play({ n: n, extra: n > 30 ? n - 30 : 0, seed: n * 7919 + 13, pace: LEVELS[n - 1] }, 0.42).hearts, 3, 'three hearts on shift ' + n);
var full = 0; for (i = 1; i <= 40; i++) { g = bot.play({ n: 0, daily: true, seed: i * 104729, pace: 0.92 }, 0.55); assert(g.won, 'daily ' + i); if (g.hearts === 3) full++; } assert(full > 30, 'dailies without a loss: ' + full);
assert.deepStrictEqual(R.create({ n: 0, daily: true, seed: 5 }).list, R.create({ n: 0, daily: true, seed: 5 }).list);
// Every order starts and ends with bun and has a patty, also when the guest changes its mind.
for (i = 1; i < 60; i++) R.create({ n: 1 + i % 30, seed: i }).list.forEach(function (o) { [o.order, o.next].forEach(function (b) { if (!b) return; assert.strictEqual(b[0], R.BUN); assert.strictEqual(b[b.length - 1], R.TOP); assert(b.indexOf(R.PATTY) > 0); assert.strictEqual(b.lastIndexOf(R.TOP), b.indexOf(R.TOP)); }); });

function has(ev, e) { return ev.some(function (o) { return o.e === e; }); }
function wait(s) { var out = []; for (var t = 0; t < s; t += 0.05) out = out.concat(R.step(g, 0.05)); return out; }
function open(order, more) {      // one guest who has just sat down, and nothing else going on
  g = R.create({ n: 8, seed: 3 }); g.events = []; g.nextAt = 999; g.gap = 999; g.came = 1;
  q = { id: 50, type: 0, order: order, next: null, shake: -1, at: 0, got: false, burger: false, left: 40, max: 40 }; for (var k in more || {}) q[k] = more[k]; g.seats[0] = q; g.sel = 0; return g;
}
var B = [R.BUN, R.PATTY, R.CHEESE, R.TOP];
open(B); assert(has(R.add(g, R.CHEESE), 'no')); R.add(g, R.BUN); assert.strictEqual(q.at, 1); R.raw(g); assert(has(R.flip(g, 0), 'pink')); wait(4.1); R.flip(g, 0); assert.strictEqual(q.at, 2); R.add(g, R.CHEESE); assert(has(R.add(g, R.BUN), 'served')); assert.strictEqual(g.served, 1);
// A forgotten patty burns, and has to be thrown away.
open(B); R.raw(g); assert(has(wait(12), 'burnt')); R.add(g, R.BUN); assert(has(R.flip(g, 0), 'binned')); assert.strictEqual(q.at, 1);
// No gravity: open burgers come apart, a caught piece goes back, and patience waits.
open(B); q.at = 3; g.zero = 6.5; g.pull = 0.1; ev = wait(0.3); assert(has(ev, 'float')); assert.strictEqual(q.at, 2); assert.strictEqual(q.left, 40); assert(has(R.grab(g, g.floats[0].id), 'caught')); assert.strictEqual(q.at, 3);
// A saucer steals a burger, unless it is sent away.
open(B); q.at = 3; g.ufo = { seat: 0, t: 0, away: false }; assert(has(wait(4.4), 'stolen')); assert.strictEqual(q.at, 0); open(B); q.at = 3; g.ufo = { seat: 0, t: 0, away: false }; R.shoo(g); wait(5); assert.strictEqual(q.at, 3);
// A guest who also wants a drink waits for it. An angry guest costs a heart.
open(B, { shake: 0 }); g.cups = [null]; q.at = 3; assert(!has(R.add(g, R.BUN), 'served')); R.cup(g, 0); wait(3.4); assert(has(R.cup(g, 0), 'served')); open(B, { left: 1 }); assert(has(wait(1.2), 'left')); assert.strictEqual(g.hearts, 2);
// The one who changes its mind keeps what is on the plate. The time warp slows the clock.
open([R.BUN, R.PATTY, R.LEAF, R.TOP], { next: [R.BUN, R.SLIME, R.PATTY, R.TOP], at: 1 }); g.grill[0] = { t: 5 }; assert(has(R.flip(g, 0), 'shift')); assert.deepStrictEqual(q.order, [R.BUN, R.PATTY, R.PATTY, R.TOP]);
open(B); g.charge = 4; R.warp(g); wait(2); assert(q.left > 39);
console.log('Out to Launch: ok');
