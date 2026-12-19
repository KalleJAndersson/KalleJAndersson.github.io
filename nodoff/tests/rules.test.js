/* node nodoff/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function wait(r, secs) { for (var i = 0; i < secs * 60 && !r.over; i++) R.tick(r, 1 / 60); }
function waitFor(r, p) { while (!r.over && r.p < p) R.tick(r, 1 / 120); }

test('left alone, your head lands on the stranger', function () {
  var r = R.newRun(1);
  wait(r, 30);
  assert.ok(r.over); assert.strictEqual(r.reason, 'landed'); assert.strictEqual(r.p, 1);
});

test('a late nod is worth more than an early one, and very close counts double', function () {
  var a = R.newRun(2); a.nextBump = 1e9; waitFor(a, 0.4); var early = R.tap(a).pts;
  var b = R.newRun(2); b.nextBump = 1e9; waitFor(b, 0.7); var late = R.tap(b).pts;
  var c = R.newRun(2); c.nextBump = 1e9; waitFor(c, 0.9); var res = R.tap(c);
  assert.ok(late > early, late + ' > ' + early);
  assert.strictEqual(res.kind, 'close');
  assert.ok(res.pts >= 2 * Math.round(100 * 0.81));
});

test('three twitches (tapping while still upright) and the stranger moves seats', function () {
  var r = R.newRun(3);
  assert.strictEqual(R.tap(r).kind, 'twitch');
  R.tap(r);
  assert.ok(!r.over);
  R.tap(r);
  assert.ok(r.over); assert.strictEqual(r.reason, 'moved'); assert.strictEqual(r.score, 0);
});

test('a bump jolts your head closer, with a warning first', function () {
  var r = R.newRun(4);
  var warned = false, before = 0;
  while (r.bumps === 0) { if (R.bumpWarning(r)) warned = true; before = r.p; R.tick(r, 1 / 120); if (r.p >= 0.5 && !r.bumps) { R.tap(r); } }
  assert.ok(warned);
  assert.ok(r.p >= R.BUMP - 1e-9 || r.over);
});

test('every few nods there is a new stop with a new stranger, and one twitch is forgiven', function () {
  var r = R.newRun(5); r.nextBump = 1e9;
  R.tap(r); assert.strictEqual(r.strikes, 1);
  var who = r.stranger;
  for (var i = 0; i < R.NODS_PER_STOP; i++) { waitFor(r, 0.5); R.tap(r); }
  assert.strictEqual(r.stop, 2); assert.notStrictEqual(r.stranger, who); assert.strictEqual(r.strikes, 0);
});

test('it gets sleepier: later nods sag faster', function () {
  var r = R.newRun(6); r.sleepy = 1;
  var a = R.rate(r); r.nods = 40; assert.ok(R.rate(r) > a * 1.5);
});

test('the same seed gives the same ride; best score is kept', function () {
  function ride(seed) { var r = R.newRun(seed); while (!r.over && r.t < 120) { R.tick(r, 1 / 60); if (r.p > 0.6 && !R.bumpWarning(r)) R.tap(r); } return r; }
  var a = ride(9), b = ride(9);
  assert.strictEqual(a.score, b.score); assert.strictEqual(a.t, b.t);
  var s = R.freshSave();
  assert.ok(R.finishRun(s, a)); assert.strictEqual(s.best, a.score);
  assert.ok(!R.finishRun(s, { score: 1, stop: 1 })); assert.strictEqual(s.best, a.score);
});

console.log(passed + ' passed');
