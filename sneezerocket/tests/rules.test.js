/* node sneezerocket/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function median(p, boosts) {
  var s = [];
  for (var seed = 1; seed <= 40; seed++) s.push(R.score(R.simulate(seed, p, boosts)));
  s.sort(function (a, b) { return a - b; });
  return s[20];
}

test('holding longer tips your head back: angle and power both grow', function () {
  assert.ok(R.angleOf(0.8) > R.angleOf(0.2));
  assert.ok(R.speedOf(0.8) > R.speedOf(0.2));
});

test('a middle hold beats a tiny one, and holding too long goes straight up', function () {
  var mid = median(0.55), tiny = median(0.1);
  assert.ok(mid > tiny * 2, mid + ' vs ' + tiny);
  var r = R.newRun(3);
  while (r.phase === 'hold') R.hold(r, 1 / 60);
  assert.ok(r.auto);
  while (r.phase === 'fly') R.tick(r, 1 / 60);
  assert.ok(R.score(r) < mid / 3, 'auto sneeze ' + R.score(r));
});

test('mid-air tissues push you further, and there are only three', function () {
  assert.ok(median(0.55, [0.8, 1.4, 2]) > median(0.55));
  var r = R.newRun(4); r.p = 0.5; R.release(r);
  assert.ok(R.boost(r) && R.boost(r) && R.boost(r));
  assert.ok(!R.boost(r));
  assert.strictEqual(r.tissues, 0);
});

test('every flight ends: you roll to a stop on the floor', function () {
  for (var seed = 1; seed <= 30; seed++) {
    var r = R.simulate(seed, 0.3 + (seed % 7) / 10, [1]);
    assert.strictEqual(r.phase, 'done');
    assert.ok(r.t < 60, 'seed ' + seed + ' never stopped');
  }
});

test('librarians shush you for bonus points, and things are hit only once', function () {
  var found = false;
  for (var seed = 1; seed <= 60 && !found; seed++) {
    var r = R.simulate(seed, 0.6, [1, 1.5, 2]);
    var libs = r.hits.filter(function (h) { return h.kind === 'librarian'; }).length;
    if (libs) { found = true; assert.ok(r.bonus >= libs * R.KINDS.librarian.bonus); }
    var xs = r.hits.map(function (h) { return h.x; });
    assert.strictEqual(new Set(xs).size, xs.length);
  }
  assert.ok(found);
});

test('the same seed and timing give the same flight; best score is kept', function () {
  var a = R.simulate(7, 0.5, [1]), b = R.simulate(7, 0.5, [1]);
  assert.strictEqual(R.score(a), R.score(b));
  var s = R.freshSave();
  assert.ok(R.finishRun(s, a)); assert.strictEqual(s.best, R.score(a));
  assert.ok(!R.finishRun(s, R.simulate(7, 0.05)));
});

console.log(passed + ' passed');
