/* node whoflops/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('levels are the same every time and have one clear answer', function () {
  for (var n = 1; n <= R.LEVELS; n++) {
    var a = R.makeLevel(n), b = R.makeLevel(n);
    assert.deepStrictEqual(a.lanes, b.lanes);
    var rc = R.recipe(n), t = a.times.slice().sort(function (x, y) { return x - y; });
    if (a.mode === 'first') assert.ok(t[1] / t[0] >= rc.margin - 1e-9, 'level ' + n);
    else assert.ok(t[3] / t[2] >= rc.margin - 1e-9, 'level ' + n);
    assert.strictEqual(R.flopTime(a.lanes[a.answer]), a.mode === 'first' ? t[0] : t[3]);
  }
});

test('glue halves and ice doubles the speed; a late start adds its seconds', function () {
  var plain = { speed: 2, hazardAt: 300, zones: [], wait: 0 };
  var glue = { speed: 2, hazardAt: 300, zones: [{ from: 100, to: 200, kind: 'slow' }], wait: 0 };
  var ice = { speed: 2, hazardAt: 300, zones: [{ from: 100, to: 200, kind: 'fast' }], wait: 0 };
  var late = { speed: 2, hazardAt: 300, zones: [], wait: 2 };
  var v = R.flopTime(plain);
  assert.ok(Math.abs(R.flopTime(glue) - (v + v / 3)) < 1e-9);
  assert.ok(Math.abs(R.flopTime(ice) - (v - v / 6)) < 1e-9);
  assert.ok(Math.abs(R.flopTime(late) - (v + 2)) < 1e-9);
});

test('people walk to their hazard and stop there', function () {
  var lane = R.makeLevel(12).lanes[0];
  var ft = R.flopTime(lane), prev = -1;
  for (var t = 0; t <= ft; t += 0.05) { var p = R.posAt(lane, t); assert.ok(p >= prev - 1e-9); prev = p; }
  assert.ok(Math.abs(R.posAt(lane, ft) - lane.hazardAt) < 1e-6);
  assert.strictEqual(R.posAt(lane, ft + 5), lane.hazardAt);
});

test('later levels mix in glue, ice, late starts and "who flops LAST"', function () {
  var all = []; for (var n = 1; n <= R.LEVELS; n++) all.push(R.makeLevel(n));
  assert.ok(all.slice(0, 5).every(function (l) { return l.lanes.every(function (x) { return !x.zones.length && !x.wait; }); }));
  assert.ok(all.some(function (l) { return l.mode === 'last'; }));
  assert.ok(all.some(function (l) { return l.lanes.some(function (x) { return x.wait; }); }));
  assert.ok(all.some(function (l) { return l.lanes.some(function (x) { return x.zones.some(function (z) { return z.kind === 'fast'; }); }); }));
});

test('a right guess unlocks the next level, a first-try call earns a star', function () {
  var s = R.freshSave(), lv = R.makeLevel(1);
  assert.ok(!R.guess(lv, (lv.answer + 1) % 4));
  R.finishLevel(s, lv, false, true);
  assert.strictEqual(s.unlocked, 1);
  R.finishLevel(s, lv, true, false);
  assert.strictEqual(s.unlocked, 2);
  assert.strictEqual(R.starCount(s), 0);
  R.finishLevel(s, R.makeLevel(2), true, true);
  assert.strictEqual(R.starCount(s), 1);
});

console.log(passed + ' passed');
