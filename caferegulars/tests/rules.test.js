/* node caferegulars/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function each(fn) { for (var n = 1; n <= R.LEVELS + R.EXTRA.length; n++) for (var s = 1; s <= 200; s++) fn(R.newDay(n, n * 1000 + s), n); }

test('the same seed gives the same day', function () {
  assert.deepStrictEqual(R.newDay(14, 5), R.newDay(14, 5));
  assert.notDeepStrictEqual(R.newDay(14, 5), R.newDay(14, 6));
});

test('what you see is enough to know every order', function () {
  each(function (d, n) {
    var know = {}, seat = d.people.map(function (_, i) { return i; });
    d.steps.forEach(function (s) {
      if (s.dish) know[s.who] = s.dish;
      if (s.t === 'same') { assert.ok(know[s.as], 'points at someone who has ordered'); know[s.who] = know[s.as]; }
      if (s.t === 'usual') {
        var reg = R.REGULARS.filter(function (r) { return r.face === d.people[s.who].face; })[0];
        assert.ok(reg.day < n, 'met before');
        know[s.who] = reg.dish;
      }
      if (s.t === 'swap') { assert.notStrictEqual(s.a, s.b); var t = seat[s.a]; seat[s.a] = seat[s.b]; seat[s.b] = t; }
    });
    d.people.forEach(function (_, w) { assert.strictEqual(know[w], d.order[w]); });
    assert.deepStrictEqual(seat, d.seat);
  });
});

test('nobody in a "same as" pair changes their mind', function () {
  each(function (d) {
    d.steps.filter(function (s) { return s.t === 'same'; }).forEach(function (s) {
      assert.ok(!d.steps.some(function (x) { return x.t === 'change' && (x.who === s.who || x.who === s.as); }));
    });
  });
});

test('every order is on the menu, menu has no doubles, guests are all different', function () {
  each(function (d) {
    d.order.forEach(function (o) { assert.ok(d.menu.indexOf(o) >= 0); });
    assert.strictEqual(d.menu.length, d.cfg.menu);
    assert.strictEqual(new Set(d.menu).size, d.menu.length);
    assert.strictEqual(new Set(d.people.map(function (p) { return p.face; })).size, d.cfg.guests);
  });
});

test('a new regular comes back the next day with "the usual"', function () {
  R.REGULARS.forEach(function (r) {
    for (var s = 1; s < 50; s++) {
      assert.ok(R.newDay(r.day, s).steps.some(function (x) { return x.t === 'meet'; }));
      var d = R.newDay(r.day + 1, s);
      assert.ok(d.steps.some(function (x) { return x.t === 'usual' && d.people[x.who].face === r.face; }));
    }
  });
});

test('an extra day only brings regulars the player has met', function () {
  for (var s = 1; s < 200; s++) for (var n = R.LEVELS + 1; n <= R.LEVELS + R.EXTRA.length; n++) {
    R.newDay(n, s, 18).people.forEach(function (p) { assert.notStrictEqual(p.name, 'Merle'); });
  }
});

test('serving: right, wrong, again, done', function () {
  each(function (d) {
    var w = R.next(d), bad = d.menu.filter(function (m) { return m !== d.order[w]; })[0];
    assert.strictEqual(R.serve(d, w, bad), 'wrong');
    while (!d.done) { w = R.next(d); assert.strictEqual(R.serve(d, w, d.order[w]), 'right'); }
    assert.strictEqual(R.serve(d, w, d.order[w]), 'again');
  });
});

console.log(passed + ' passed');
