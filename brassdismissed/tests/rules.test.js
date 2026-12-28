/* node brassdismissed/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function stairs() { var g = R.newGame(3); while (g.wave < 1) R.step(g, R.STEP); g.band = []; g.rows = []; g.bird = null; g.pos = 8; g.last = 0; g.events = []; return g; }
function man(g, kind, lane, row) { var m = { id: ++g.id, kind: kind, lane: lane, row: row, hp: kind === 'tuba' ? 2 : 1, moved: g.pos, fromLane: lane, fromRow: row, hit: -9 }; g.band.push(m); g.parts[kind] = true; return m; }
function kinds(g) { return g.events.map(function (e) { return e.type; }); }

test('a throw right on the beat is perfect and sends the first two home', function () { var g = stairs(); [2, 3, 4].forEach(function (r) { man(g, 'trumpet', 1, r); }); assert.strictEqual(R.toss(g, 1), 'perfect'); assert.strictEqual(g.band.length, 1); assert.strictEqual(g.band[0].row, 2); assert.strictEqual(g.combo, 1); });
test('a little late is good and takes one, far off the beat takes nobody', function () { var g = stairs(); man(g, 'trumpet', 1, 2); man(g, 'trumpet', 1, 3); g.pos = 8.18; assert.strictEqual(R.toss(g, 1), 'good'); assert.strictEqual(g.band.length, 1); g = stairs(); man(g, 'trumpet', 1, 2); g.pos = 8.45; assert.strictEqual(R.toss(g, 1), 'flop'); assert.strictEqual(g.band.length, 1); });
test('one throw for every beat, so tapping fast does not help', function () { var g = stairs(); man(g, 'trumpet', 1, 2); man(g, 'trumpet', 2, 2); R.toss(g, 1); assert.strictEqual(R.toss(g, 2), 'wait'); assert.strictEqual(g.band.length, 1); });
test('an empty lane halves the row of good throws', function () { var g = stairs(); g.combo = 12; assert.strictEqual(R.mult(g), 2); assert.strictEqual(R.toss(g, 0), 'miss'); assert.strictEqual(g.combo, 6); });
test('the last one with an instrument takes it out of the song', function () { var g = stairs(); man(g, 'trumpet', 0, 2); man(g, 'drum', 2, 2); assert(g.parts.trumpet); R.toss(g, 0); assert(!g.parts.trumpet); assert(g.parts.drum); assert(kinds(g).indexOf('part') >= 0); });
test('someone at the bottom wakes the baby, and three times ends the round', function () { var g = R.newGame(9), n = 0; while (!g.over && g.t < 400) { R.step(g, R.STEP); n += kinds(g).filter(function (k) { return k === 'wake'; }).length; g.events = []; } assert(g.over); assert.strictEqual(n, 3); assert.strictEqual(g.hearts, 0); });
test('the same seed gives the same band', function () { assert.strictEqual(round(7, 0.7, true, 200).score, round(7, 0.7, true, 200).score); assert.notStrictEqual(round(7, 0.7, true, 200).score, round(8, 0.7, true, 200).score); });
test('late headphones are learned within a few throws', function () { var g = stairs(), late = 0.11, last; for (var i = 0; i < 40; i++) { g.pos = 8 + i * 2 + late / (60 / g.bpm); man(g, 'trumpet', 1, 2); last = R.toss(g, 1); } assert.strictEqual(last, 'perfect'); });
test('good timing pays, and every round ends', function () { function mid(p, c) { return [1, 2, 3, 4, 5].map(function (s) { var g = round(s, p, c, 1500); assert(g.over, 'seed ' + s); return g.score; }).sort(function (a, b) { return a - b; })[2]; } assert(mid(0.7, true) > mid(0, false) * 2.5); });
console.log(passed + ' tests passed');
