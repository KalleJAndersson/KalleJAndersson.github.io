/* node littlebigbang/tests/rules.test.js   (SHOW=1 prints how long the bots last) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(g, secs) { for (var i = 0; i < secs * 240 && !g.over; i++) { R.step(g, R.STEP); } g.events.length = 0; }

// careless: drops anywhere. careful: aims at one of the same kind when it can be reached.
function play(seed, careful, max) {
  var g = R.newGame(seed), n = seed * 7.7;
  while (!g.over && g.drops < max) {
    var a = (n += 2.4), r = R.radius(g.held), low = 99;
    if (careful) for (var i = 0; i < 36; i++) {
      var t = i / 36 * Math.PI * 2, d = R.landing(g, t, r), x = Math.cos(t) * d, y = Math.sin(t) * d, hit = g.list.some(function (b) { return (b.kind === g.held || g.held < 0) && Math.hypot(b.x - x, b.y - y) < b.r + r + 0.05; });
      var v = d + r - (hit ? 6 : 0); if (v < low) { low = v; a = t; }
    }
    R.drop(g, a); run(g, 0.65);
  }
  return g;
}

test('two of a kind that touch become the next kind', function () {
  var g = R.newGame(1); R.add(g, 2, -1, 0); R.add(g, 2, 1, 0); run(g, 1.5);
  assert.deepStrictEqual(g.list.map(function (b) { return b.kind; }), [3]); assert.ok(g.score > 0);
});
test('a comet lifts whatever it hits', function () {
  var g = R.newGame(1); R.add(g, 5, 0, 0); run(g, 0.5); g.held = R.COMET; R.drop(g, 1); run(g, 1.5);
  assert.deepStrictEqual(g.list.map(function (b) { return b.kind; }), [6]);
});
test('two suns make a black hole: the sky is emptied and the next one is worth more', function () {
  var g = R.newGame(1); R.add(g, 9, -1.9, 0); R.add(g, 9, 1.9, 0); R.add(g, 1, 0, 3); run(g, 6);
  assert.strictEqual(g.sky, 2); assert.strictEqual(g.list.length, 0); assert.ok(g.score >= 500); assert.ok(!g.over);
  assert.ok(R.drop(g, 0));
});
test('a pile comes to rest without overlaps and nothing flies away', function () {
  var g = R.newGame(3); for (var i = 0; i < 9; i++) { g.held = i % 2 ? 6 : 3 + i % 3; R.drop(g, i * 2.1); run(g, 0.8); }
  g.over = false; run(g, 2);
  g.list.forEach(function (a) { assert.ok(Math.hypot(a.x, a.y) < 7); g.list.forEach(function (b) { if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > (a.r + b.r) * 0.93); }); });
});
test('careless play ends, careful play lasts longer and scores more', function () {
  var a = [], b = [];
  for (var s = 1; s <= 4; s++) { a.push(play(s, false, 400)); b.push(play(s, true, 400)); }
  if (process.env.SHOW) [a, b].forEach(function (l) { console.log(l.map(function (g) { return g.score + ' pts ' + g.drops + ' drops, best ' + g.best + ' sky ' + g.sky + ' n' + g.list.length; }).join(' | ')); });
  function sum(l) { return l.reduce(function (t, g) { return t + g.score; }, 0); }
  assert.ok(a.every(function (g) { return g.over; })); assert.ok(sum(b) > sum(a) * 1.5);
});
console.log(passed + ' passed');
