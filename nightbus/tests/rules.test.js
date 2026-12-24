/* node nightbus/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function each(fn) { for (var n = 1; n <= R.LEVELS + R.EXTRA.length; n++) for (var s = 1; s <= 200; s++) fn(R.newRide(n, n * 1000 + s), n); }

test('the same seed gives the same ride', function () {
  assert.deepStrictEqual(R.newRide(12, 5), R.newRide(12, 5));
  assert.notDeepStrictEqual(R.newRide(12, 5), R.newRide(12, 6));
});

test('replaying the stops gives the answer, and nobody gets off who is not on', function () {
  each(function (r) {
    var on = [], home = [];
    r.stops.forEach(function (st) {
      st.off.forEach(function (x) { assert.ok(on.indexOf(x) >= 0); on.splice(on.indexOf(x), 1); home.push(x); });
      st.on.forEach(function (x) {
        assert.ok(on.indexOf(x) < 0);
        if (home.indexOf(x) >= 0) home.splice(home.indexOf(x), 1);
        on.push(x);
      });
      assert.ok(on.length <= R.SEATS && on.length > 0);
    });
    assert.deepStrictEqual(r.aboard, on);
    assert.deepStrictEqual(r.answer.slice().sort(), (r.cfg.ask === 'off' ? home : on).slice().sort());
  });
});

test('the tray holds every answer, some wrong ones and no doubles', function () {
  each(function (r) {
    r.answer.forEach(function (x) { assert.ok(r.tray.indexOf(x) >= 0); });
    assert.ok(r.tray.length >= r.answer.length + 2);
    assert.strictEqual(new Set(r.tray).size, r.tray.length);
    r.tray.forEach(function (x) { assert.ok(r.riders[x]); });
  });
});

test('from level 2 someone always gets off', function () {
  each(function (r, n) { if (n > 1) assert.ok(r.stops.some(function (s) { return s.off.length; })); });
});

test('tapping: right, wrong, again, and the order question', function () {
  each(function (r) {
    var bad = r.tray.filter(function (x) { return r.answer.indexOf(x) < 0; })[0];
    assert.strictEqual(R.tap(r, bad), 'wrong');
    if (r.cfg.ask === 'order') assert.strictEqual(R.tap(r, r.answer[1]), 'wrong');
    r.answer.forEach(function (x) { assert.strictEqual(R.tap(r, x), 'right'); });
    assert.ok(r.done);
    assert.strictEqual(R.tap(r, r.answer[0]), 'again');
  });
});

console.log(passed + ' passed');
