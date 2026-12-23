/* node royalflush/tests/rules.test.js   (SHOW=1 prints how long players of different skill last) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function c(s) { return s.split(' ').map(function (t) { return t === '*' ? R.JOKER : ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'].indexOf(t.slice(0, -1)) + 13 * 'hsdc'.indexOf(t.slice(-1)); }); }
function name(s) { return R.HANDS[R.rank(c(s))].id; }

test('every poker hand is known', function () {
  var list = { '2h': 'none', '2h 9s': 'none', '8h 8s': 'pair', '8h 2s 8d 4c Kc': 'pair', '5d 5c Jh Js': 'two', '7h 7s 7d': 'three', '4h 5s 6s 7c 8d': 'straight', 'Ah 2s 3s 4c 5d': 'straight', '10h Js Qs Kc Ad': 'straight', 'Qh Ks As 2c 3d': 'none', '2c 5c 9c Jc Kc': 'flush', '2c 5c 9c Jc': 'none', '9h 9s 9c Kd Kh': 'house', 'Qh Qs Qd Qc': 'four', '5s 6s 7s 8s 9s': 'sflush', '10h Jh Qh Kh Ah': 'royal', 'Ah 2h 3h 4h 5h': 'sflush' };
  Object.keys(list).forEach(function (k) { assert.strictEqual(name(k), list[k], k); });
});
test('a plunger stands for any card', function () {
  var list = { '* 9s': 'pair', '7h 7s *': 'three', '4h 5s * 7c 8d': 'straight', '2c 5c * Jc Kc': 'flush', '9h 9s * Kd Kh': 'house', '10h Jh * Kh Ah': 'royal', '* * 5s': 'three', '* 6s 7s * 9s': 'sflush', '* Js Qh': 'pair' };
  Object.keys(list).forEach(function (k) { assert.strictEqual(name(k), list[k], k); });
});
test('a flush needs neighbours, clears them, and cards fall down', function () {
  var g = R.newGame(3), was = g.grid.slice(); assert.strictEqual(R.flush(g, [0, 2]), null); assert.strictEqual(R.flush(g, [0, 0]), null); assert.strictEqual(R.flush(g, []), null);
  var r = R.flush(g, [10, 16]); assert.ok(r); assert.strictEqual(g.grid[10], was[5]); assert.strictEqual(g.grid[5], was[0]); assert.strictEqual(g.grid[16], was[11]); assert.strictEqual(g.grid[15], was[15]); assert.strictEqual(new Set(g.ids).size, 25);
});
test('ducks cannot be drawn through, and float off when you flush beside them', function () {
  var g = R.newGame(4); g.grid[12] = R.DUCK; assert.ok(!R.can(g, [], 12)); assert.strictEqual(R.flush(g, [11, 12]), null); assert.deepStrictEqual(R.flush(g, [6, 7]).ducks, [12]);
});
test('good hands take water out, a full room ends it', function () {
  var g = R.newGame(5); c('9h 9s 9c Kd Kh').forEach(function (k, i) { g.grid[i] = k; }); g.water = 60; R.flush(g, [0, 1, 2, 3, 4]); assert.ok(g.water < 45);
  g.water = 99; g.grid[0] = c('2h')[0]; g.grid[1] = c('9s')[0]; assert.ok(R.flush(g, [0, 1]).over); assert.strictEqual(R.flush(g, [0, 1]), null);
});
test('seeing better hands lasts longer and scores more, and nobody lasts for ever', function () {
  var res = [0, 0.3, 0.7].map(function (eye) {
    var n = 0, sc = 0, N = 8; for (var s = 0; s < N; s++) { var g = R.newGame(s + 1), r = R.rng(s + 50); while (!g.over) { R.flush(g, R.best(g, r() < eye ? 5 : r() < 0.6 ? 3 : 2).path); assert.ok(g.flushes < 400); } n += g.flushes / N; sc += g.score / N; }
    if (process.env.SHOW) console.log('sees', eye, 'flushes', Math.round(n), 'score', Math.round(sc)); return { n: n, sc: sc };
  });
  assert.ok(res[0].n > 12 && res[0].n < res[1].n && res[1].n < res[2].n && res[0].sc < res[1].sc);
});
console.log(passed + ' tests passed');
