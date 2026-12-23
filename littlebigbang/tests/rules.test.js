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
test('the first sky asks for two Stripes, later ones for Ember and then the Sun', function () {
  var g = R.newGame(1); R.add(g, 7, -1.5, 0); R.add(g, 7, 1.5, 0); run(g, 6);
  assert.strictEqual(g.sky, 2); assert.deepStrictEqual(g.rules, ['spin']);
  R.add(g, 7, -1.5, 0); R.add(g, 7, 1.5, 0); run(g, 2); assert.strictEqual(g.sky, 2); assert.strictEqual(g.best, 8);
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6, 9, 10].map(function (n) { return R.rules(n).join('+'); }), ['', 'spin', 'ice', 'beat', 'twins', 'spin+ice', 'twins+spin', 'spin+ice']);
});
test('twins: every drop is two', function () {
  var g = R.newGame(1); g.sky = 5; g.rules = R.rules(5); R.drop(g, 0); assert.strictEqual(g.list.length, 2); assert.strictEqual(g.drops, 1);
});
test('planets do their thing when they are made', function () {
  function make(kind, others) {      // two of the kind below meet next to the others
    var g = R.newGame(1); g.sky = 3; others.forEach(function (o) { R.add(g, o[0], o[1], o[2]).landed = true; });
    var r = R.radius(kind - 1); R.add(g, kind - 1, -r * 0.98, 0); R.add(g, kind - 1, r * 0.98, 0); R.step(g, R.STEP); return g;
  }
  function kinds(g) { return g.list.map(function (b) { return b.kind; }).sort().join(); }
  assert.ok(make(1, [[3, 0, 1.3]]).list[0].ice > 0);
  assert.ok(make(2, []).tide > 0);
  assert.strictEqual(kinds(make(4, [[1, 0, 1.4], [5, 0, -2.2]])), '2,4,5');
  assert.ok(make(6, []).magnet > 0);
  assert.ok(make(7, []).swirl);
  assert.strictEqual(kinds(make(8, [[2, 0, 2.6], [3, 0, -2.8]])), '3,8');
});
test('life on Home grows with drops, sends a comet, and is lost when two Homes merge', function () {
  var g = R.newGame(1), h = R.add(g, R.HOME, 0, 0), i; h.landed = true;
  run(g, 5); assert.strictEqual(h.life, 0);          // waiting gives nothing
  for (i = 0; i < 9; i++) { R.drop(g, 1); g.list = [h]; g.t += 1; }
  assert.strictEqual(R.stage(h), 2); g.next = 0; R.drop(g, 1); g.list = [h]; assert.strictEqual(g.next, R.COMET); assert.strictEqual(R.stage(h), 3);
  h.x = -0.9; R.add(g, R.HOME, 0.9, 0); g.score = 0; R.step(g, R.STEP); assert.ok(g.score >= 30); assert.ok(g.list.every(function (b) { return !b.life; }));
});
test('the flick needs a full meter, empties it and keeps everything inside', function () {
  var g = R.newGame(2); for (var i = 0; i < 8; i++) { g.held = 2 + i % 4; R.drop(g, i * 2.1); run(g, 0.7); }
  g.flick = 0.5; assert.ok(!R.flick(g, 1)); g.flick = 1; assert.ok(R.flick(g, -1)); assert.strictEqual(g.flick, 0); run(g, 3);
  assert.ok(!g.over); g.list.forEach(function (a) { assert.ok(Math.hypot(a.x, a.y) < 6); });
});
test('careless play ends, careful play lasts longer and scores more', function () {
  var a = [], b = [];
  for (var s = 1; s <= 4; s++) { a.push(play(s, false, 400)); b.push(play(s, true, 400)); }
  if (process.env.SHOW) [a, b].forEach(function (l) { console.log(l.map(function (g) { return g.score + ' pts ' + g.drops + ' drops, best ' + g.best + ' sky ' + g.sky + ' n' + g.list.length; }).join(' | ')); });
  function sum(l) { return l.reduce(function (t, g) { return t + g.score; }, 0); }
  assert.ok(a.every(function (g) { return g.over; })); assert.ok(sum(b) > sum(a) * 1.5);
});
console.log(passed + ' passed');
