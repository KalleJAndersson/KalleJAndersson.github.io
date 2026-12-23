/* node knockitoff/tests/rules.test.js   (SHOW=1 prints how often a decent player beats each cat, and how long a match takes) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
var plain = { things: ['mug'], quick: 10, eye: 0.3, miss: 1 };
function run(g, s) { for (var i = 0; i < s * 240; i++) R.step(g, R.STEP); }

test('over your edge is a point for the other cat, and a fish counts double', function () {
  var g = R.newGame(plain, rng(1)); g.wait = 99; g.paws[0].tx = 1; run(g, 0.4); R.add(g, 'mug', 5, 13, 0, 9); run(g, 1); assert.deepStrictEqual(g.score, [0, 1]);
  g.paws[1].tx = 1; run(g, 0.4); R.add(g, 'fish', 5, 3, 0, -12); run(g, 1); assert.deepStrictEqual(g.score, [2, 1]);
});
test('the corners have a rim, so things only fall in the middle', function () {
  var g = R.newGame(plain, rng(2)); g.wait = 99; var o = R.add(g, 'mug', 0.9, 12, 0, 12); run(g, 0.6); assert.deepStrictEqual(g.score, [0, 0]); assert.ok(o.vy < 0);
});
test('a swat sends it to the other side', function () {
  var g = R.newGame(plain, rng(3)); g.wait = 99; var o = R.add(g, 'yarn', 5, 11); g.paws[0].ty = 8; run(g, 0.4); assert.ok(o.y < 8 && o.vy < -5, o.y + ' ' + o.vy);
});
test('a hard hit breaks the cookie jar in three', function () {
  var g = R.newGame(plain, rng(3)); g.wait = 99; R.add(g, 'jar', 5, 10.5); run(g, 0.4); g.paws[0].ty = 7.5; run(g, 0.12);
  assert.strictEqual(g.things.filter(function (o) { return o.kind === 'cookie'; }).length, 3);
});
test('the cucumber scares a paw away, tuna makes it big', function () {
  var g = R.newGame(plain, rng(4)); g.wait = 99; g.cuke = { x: 5, y: 9, vx: 0, a: 0, t: 0 }; g.paws[0].ty = 9; run(g, 0.4); assert.ok(g.paws[0].scared > 0);
  g = R.newGame(plain, rng(4)); g.wait = 99; g.tuna = { x: 5, y: 7.5, t: 0 }; g.paws[0].ty = 7.5; run(g, 0.5); assert.ok(g.paws[0].big > 0 && g.paws[0].r > 1.3);
});
test('nobody can sit on a thing: it slides off their own edge', function () {
  var g = R.newGame(plain, rng(5)); g.wait = 99; g.paws[0].tx = 0; R.add(g, 'mug', 5, 12); run(g, 12); assert.strictEqual(g.score[1], 1);
});
test('matches end, and later cats are harder', function () {
  var player = { quick: 14.5, eye: 0.2, miss: 1.35 }, rate = R.LEVELS.map(function (L, i) {
    var won = 0, time = 0, N = process.env.SHOW ? 30 : 8;
    for (var s = 0; s < N; s++) {
      var g = R.newGame(L, rng(s * 91 + i)), a = R.mind(0, player), b = R.mind(1, L), n = 0;
      while (!g.over) { if (n % 4 === 0) { R.think(g, a, 4 * R.STEP); R.think(g, b, 4 * R.STEP); } R.step(g, R.STEP); g.events.length = 0; assert.ok(n++ < 240 * 400, 'ends'); }
      if (g.winner === 0) won++; time += g.t;
    }
    if (process.env.SHOW) console.log(L.name, 'player wins', Math.round(won / N * 100) + '%', 'seconds', Math.round(time / N));
    return won / N;
  });
  assert.ok(rate[0] >= 0.75 && rate[0] + rate[1] > rate[8] + rate[9]);
});
console.log(passed + ' tests passed');
