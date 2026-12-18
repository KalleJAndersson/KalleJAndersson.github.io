/* node <folder>/tests/rules.test.js
 * TEMPLATE: keep the style (plain assert, no packages), replace the tests. */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('the same seed gives the same game', function () {
  var a = R.newRun(42), b = R.newRun(42), c = R.newRun(43);
  var seqA = [], seqB = [], seqC = [];
  for (var i = 0; i < 20; i++) {
    seqA.push(a.lit); R.tap(a, a.lit);
    seqB.push(b.lit); R.tap(b, b.lit);
    seqC.push(c.lit); R.tap(c, c.lit);
  }
  assert.deepStrictEqual(seqA, seqB);
  assert.notDeepStrictEqual(seqA, seqC);
});

test('a hit scores, a miss breaks the combo, the run ends on time', function () {
  var r = R.newRun(7);
  assert.ok(R.tap(r, r.lit) > 0);
  assert.strictEqual(r.combo, 1);
  assert.strictEqual(R.tap(r, (r.lit + 1) % 16), 0);
  assert.strictEqual(r.combo, 0);
  R.tick(r, R.TIME);
  assert.ok(r.over);
  assert.strictEqual(R.tap(r, r.lit), 0);
});

test('a quick player beats a slow one, and badges are won once', function () {
  function play(delay) {
    var r = R.newRun(1);
    while (!r.over) { R.tick(r, delay); R.tap(r, r.lit); }
    return r;
  }
  var quick = play(0.25), slow = play(0.9);
  assert.ok(quick.score > slow.score, quick.score + ' > ' + slow.score);
  var s = R.freshSave();
  var won = R.finishRun(s, quick);
  assert.ok(won.some(function (b) { return b.id === 'first'; }));
  assert.ok(!R.finishRun(s, quick).some(function (b) { return b.id === 'first'; }));
  assert.strictEqual(s.best, quick.score);
});

console.log(passed + ' passed');
