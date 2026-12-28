/* node molesindisguise/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function yard() { var g = R.newGame(2); g.wave = 1; g.rest = 0; g.end = 99; g.plan = [{ at: 1e9, dig: false }]; return g; }
function put(g, spot, mole, more) { var o = { id: ++g.id, spot: spot, from: 0, kind: 'dog', mole: mole, q: 0, tells: [], pot: false, hp: 1, t: 0, up: 2, state: 'up' }; Object.keys(more || {}).forEach(function (k) { o[k] = more[k]; }); g.out.push(o); return o; }
function run(g, secs) { for (var i = 0; i < secs / R.STEP && !g.over; i++) R.step(g, R.STEP); }

test('a mole gives points, a quick bop more', function () { var g = yard(), h = yard(); put(g, 3, true); assert.strictEqual(R.bop(g, 3), 'mole'); put(h, 3, true, { t: 1.8 }); R.bop(h, 3); assert(g.score > h.score && h.score > 0); });
test('a neighbour costs a vegetable and the row of right bops', function () { var g = yard(); g.combo = 9; put(g, 3, false); assert.strictEqual(R.bop(g, 3), 'friend'); assert.strictEqual(g.veg.length, 4); assert.strictEqual(g.combo, 0); assert.strictEqual(g.wrong, 1); });
test('a mole left alone walks off with a vegetable, a neighbour just goes home', function () { var g = yard(); put(g, 3, true); put(g, 5, false); run(g, 2.2); assert.strictEqual(g.veg.length, 4); assert.strictEqual(g.spared, 1); });
test('a flowerpot takes one bop to crack', function () { var g = yard(); put(g, 3, true, { pot: true, hp: 2 }); assert.strictEqual(R.bop(g, 3), 'crack'); assert.strictEqual(R.bop(g, 3), 'mole'); });
test('an empty pot is a miss, a mole just bopped is not', function () { var g = yard(); g.combo = 10; assert.strictEqual(R.bop(g, 7), 'miss'); assert.strictEqual(g.combo, 6); put(g, 3, true); R.bop(g, 3); assert.strictEqual(R.bop(g, 3), ''); assert.strictEqual(g.combo, 7); });
test('six neighbours left in peace turn on the magnifying glass', function () { var g = yard(); for (var i = 0; i < R.LENS; i++) put(g, i, false); run(g, 2.1); assert(g.shown > 6); });
test('every mole in disguise can be told from a neighbour', function () { for (var s = 1; s < 40; s++) { var g = R.newGame(s); g.wave = s % 14; g.rest = 0.001; R.step(g, R.STEP); assert(g.plan.length > 3); g.plan.forEach(function (o) { if (o.mole && o.q > 1) assert(o.tells.length > 0); if (!o.mole) assert.strictEqual(o.tells.length, 0); }); } });
test('the Molefather comes every fifth morning', function () { [4, 5, 9, 10].forEach(function (w) { var g = R.newGame(6); g.wave = w - 1; g.rest = 0.001; R.step(g, R.STEP); assert.strictEqual(!!g.boss, w % 5 === 0); }); });
test('no vegetables left ends the round', function () { var g = yard(); for (var i = 0; i < 5; i++) put(g, i, true); run(g, 2.2); assert(g.over); assert.strictEqual(g.veg.length, 0); });
test('the same seed gives the same morning', function () { assert.strictEqual(round(7, 0.7, 200).score, round(7, 0.7, 200).score); assert.notStrictEqual(round(7, 0.7, 200).score, round(8, 0.7, 200).score); });
test('good eyes pay, and every round ends', function () { function mid(p) { return [1, 2, 3, 4, 5].map(function (s) { var g = round(s, p, 2000); assert(g.over, 'seed ' + s); return g.score; }).sort(function (a, b) { return a - b; })[2]; } assert(mid(0.7) > mid(0.3) * 2); });
console.log(passed + ' tests passed');
