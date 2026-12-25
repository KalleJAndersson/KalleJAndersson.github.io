/* node shorething/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), dict = R.dictionary(require('../js/words.js')), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
// lays known letters out, row 0 first
function lay(g, rows) { g.cols = [0, 1, 2, 3, 4].map(function (x) { return rows.map(function (r, y) { return { id: 1000 + y * 5 + x, ch: r[x], wet: 0, pearl: false }; }); }); return g; }
function take(g, w) { var l = R.pick(R.tiles(g), w); assert.ok(l, 'letters for ' + w); return l; }

test('the word lists: everyday words, plurals, both spellings, no nonsense', function () {
  ['sea', 'beach', 'waves', 'colour', 'color', 'quiz', 'rapid', 'spice', 'arsenic', 'swimming'].forEach(function (w) { assert.ok(dict.has(w), w); });
  ['zzz', 'bea', 'constructor', 'qi', 'ab'].forEach(function (w) { assert.ok(!dict.has(w), w); }); assert.ok(dict.common.length > 20000);
});
test('longer words, wet letters and pearls are worth more', function () {
  var g = lay(R.newGame(1, dict), ['sears', 'tonel', 'aquid', 'mbeer']); assert.strictEqual(R.points(g, take(g, 'sea')), 30); assert.strictEqual(R.points(g, take(g, 'seat')), 60);
  var l = take(g, 'sea'); l[0].wet = 2; assert.strictEqual(R.points(g, l), 50); l[1].pearl = true; assert.strictEqual(R.points(g, l), 100); assert.strictEqual(R.points(g, take(g, 'sea').slice(0, 2)), 0);
});
test('one Qu tile is two letters', function () { var g = lay(R.newGame(1, dict), ['sears', 'tonel', 'aqiud', 'mbeet']), l = take(g, 'quiet'); assert.strictEqual(l.length, 4); assert.ok(R.play(g, l)); });
test('used letters go, the others slide down to the sea, and the beach is full again', function () {
  var g = lay(R.newGame(1, dict), ['sears', 'tonel', 'aquid', 'mbeer']), above = g.cols[0][1]; R.play(g, [g.cols[0][0], g.cols[1][0], g.cols[2][0]]); assert.strictEqual(g.cols[0][0], above); assert.strictEqual(R.tiles(g).length, 20); assert.strictEqual(R.play(g, []), null);
});
test('a wet letter left too long is taken, with a tower; a used one is safe', function () {
  var g = lay(R.newGame(1, dict), ['sears', 'tonel', 'aquid', 'mbeer']); g.cols[4][0].wet = 1; var e = R.play(g, [g.cols[0][0], g.cols[1][0], g.cols[2][0]]); assert.strictEqual(e.gone.length, 1); assert.strictEqual(g.towers, 4);
  g = lay(R.newGame(1, dict), ['sears', 'tonel', 'aquid', 'mbeer']); g.cols[0][0].wet = 1; e = R.play(g, [g.cols[0][0], g.cols[1][0], g.cols[2][0]]); assert.strictEqual(e.gone.length, 0); assert.strictEqual(g.towers, 5); assert.strictEqual(g.saved, 1);
});
test('seven letters build a tower up again, five bring a pearl, never more than five towers', function () {
  var g = lay(R.newGame(1, dict), ['beach', 'esrtl', 'aquid', 'monxy']); g.towers = 3; var e = R.play(g, take(g, 'reaches')); assert.ok(e && e.tower); assert.strictEqual(g.towers, 4); assert.ok(e.fresh.some(function (t) { return t.pearl; }));
});
test('new letters keep the wet ones and let the wave come', function () { var g = R.newGame(4, dict), blue = R.tiles(g).filter(function (t) { return t.wet; })[0]; R.dig(g); assert.strictEqual(blue.wet, 3); assert.ok(R.where(g, blue)); assert.strictEqual(g.n, 1); });
test('there is always an everyday word on the beach', function () { for (var i = 1; i <= 60; i++) { var g = R.newGame(i, dict); assert.ok(R.find(g, 7, 1), 'seed ' + i); } });
test('the same seed brings the same letters', function () { assert.strictEqual(round(5, 6, 0.1).score, round(5, 6, 0.1).score); });
test('every round ends, and knowing longer words gives more', function () {
  function mid(a, b) { var l = [1, 2, 3, 4, 5].map(function (s) { var g = round(s, a, b); assert.ok(g.over && g.n < 100, 'words ' + g.n); return g.score; }); return l.sort(function (x, y) { return x - y; })[2]; }
  var low = mid(4, 0.02), some = mid(6, 0.08), high = mid(8, 0.4); assert.ok(low * 2 < some && some * 1.5 < high, [low, some, high].join(' '));
});
console.log(passed + ' tests passed');
