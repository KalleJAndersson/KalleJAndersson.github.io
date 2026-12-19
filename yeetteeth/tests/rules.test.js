/* node yeetteeth/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// Every level must have throws that land, found by trying the whole angle x power grid.
function hits(lv, t0) {
  var out = [];
  for (var a = R.MIN_A; a <= R.MAX_A; a += 1) for (var p = 0; p <= 1.0001; p += 0.02) {
    if (R.simulate(lv, a, p, t0).result === 'hit') out.push([a, p]);
  }
  return out;
}

test('every level can be solved', function () {
  R.LEVELS.forEach(function (lv, i) {
    var found = hits(lv, 0).length + (lv.tgt.amp ? hits(lv, lv.tgt.period / 4).length : 0);
    assert.ok(found >= 3, 'level ' + (i + 1) + ' has only ' + found + ' winning throws');
  });
});

test('the first level is the easiest kind: no walls in the way, no wind', function () {
  var lv = R.LEVELS[0];
  assert.ok(!lv.wind && !lv.pads && !lv.tgt.amp);
  assert.ok(hits(lv, 0).length >= 100);
});

test('a throw that drops in over the rim is a hit; a weak throw misses on the floor', function () {
  var lv = R.LEVELS[1];
  var win = hits(lv, 0)[0];
  var s = R.simulate(lv, win[0], win[1], 0);
  assert.strictEqual(s.result, 'hit');
  assert.strictEqual(R.simulate(lv, 20, 0, 0).result, 'miss');
});

test('the same throw always lands the same way', function () {
  var lv = R.LEVELS[9];
  var a = R.simulate(lv, 47, 0.53, 1.1), b = R.simulate(lv, 47, 0.53, 1.1);
  assert.strictEqual(a.result, b.result); assert.strictEqual(a.x, b.x); assert.strictEqual(a.t, b.t);
});

test('the aiming arrow and power meter stay in range', function () {
  for (var t = 0; t < 10; t += 0.01) {
    var a = R.aimAngle(t), p = R.aimPower(t);
    assert.ok(a >= R.MIN_A - 1e-9 && a <= R.MAX_A + 1e-9);
    assert.ok(p >= -1e-9 && p <= 1 + 1e-9);
  }
});

test('fewer throws earn more stars, and stars only go up', function () {
  assert.deepStrictEqual([1, 2, 3, 4, 9].map(R.stars), [3, 2, 2, 1, 1]);
  var s = R.freshSave();
  R.finishLevel(s, 1, 5); assert.strictEqual(s.stars[1], 1); assert.strictEqual(s.unlocked, 2);
  R.finishLevel(s, 1, 1); assert.strictEqual(s.stars[1], 3);
  R.finishLevel(s, 1, 4); assert.strictEqual(s.stars[1], 3);
  assert.strictEqual(R.starTotal(s), 3);
});

console.log(passed + ' passed');
