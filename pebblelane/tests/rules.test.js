/* Run: node pebblelane/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var T = require('../js/talk.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('every generated case has exactly one possible culprit, the real one', function () {
  for (var s = 1; s <= 1500; s++) {
    var c = R.makeCase(s);
    assert.deepStrictEqual(R.suspects(c), [c.culprit], 'seed ' + s);
    assert.strictEqual(c.world[c.culprit], c.scene);
  }
});

test('the culprit lies every time, the rest never do, and nobody is "seen" at the scene', function () {
  for (var s = 1; s <= 500; s++) {
    var c = R.makeCase(s);
    c.people.forEach(function (p) {
      c.says[p].forEach(function (x) {
        assert.strictEqual(R.holds(x, c.world), p !== c.culprit);
        if (x.p !== p) assert.ok(!(x.t === 'at' && x.l === c.scene));
      });
    });
  }
});

test('alibis alone never give the answer away', function () {
  for (var s = 1; s <= 300; s++) {
    var c = R.makeCase(s), only = { scene: c.scene, people: c.people, says: {} };
    c.people.forEach(function (p) { only.says[p] = [c.says[p][0]]; });
    assert.ok(R.suspects(only).length > 1, 'seed ' + s);
  }
});

test('daily case is the same for everyone and differs day to day', function () {
  assert.deepStrictEqual(R.dailyCase(3), R.dailyCase(3));
  assert.notDeepStrictEqual(R.dailyCase(3).says, R.dailyCase(4).says);
  assert.strictEqual(R.dayNumber(new Date(2026, 11, 17, 0, 1)), 1);
  assert.strictEqual(R.dayNumber(new Date(2027, 2, 31, 12)), 105);
});

test('two hunches, then the case is lost', function () {
  var c = R.dailyCase(1), st = R.newState(c, 1);
  var wrong = c.people.filter(function (p) { return p !== c.culprit; });
  assert.strictEqual(R.accuse(c, st, wrong[0]).right, false);
  assert.ok(R.accuse(c, st, wrong[0]).error, 'same person twice');
  assert.ok(R.accuse(c, st, wrong[1]).lost);
  assert.ok(st.done && !st.won);
  var st2 = R.newState(c, 1);
  assert.ok(R.accuse(c, st2, c.culprit).right && st2.won);
});

test('streak counts solved days in a row and breaks after a missed day', function () {
  var s = R.newStats();
  R.finish(s, 1, true); R.finish(s, 2, true); R.finish(s, 2, true);
  assert.strictEqual(s.streak, 2); assert.strictEqual(s.played, 2);
  assert.strictEqual(R.currentStreak(s, 3), 2);
  assert.strictEqual(R.currentStreak(s, 4), 2, 'grace day');
  assert.strictEqual(R.currentStreak(s, 5), 0);
  R.finish(s, 5, true); assert.strictEqual(s.streak, 1); assert.strictEqual(s.best, 2);
  R.finish(s, 6, false); assert.strictEqual(s.streak, 0);
});

test('clues are collected as you ask, and every voice line fills in', function () {
  var c = R.dailyCase(2), st = R.newState(c, 2);
  assert.strictEqual(R.ask(st, c.people[0], 'where'), false);
  assert.strictEqual(R.ask(st, c.people[0], 'where'), true);
  assert.strictEqual(R.clues(c, st).length, 1);
  assert.ok(/Pebble Lane 18 Dec/.test(R.shareText(st, 3)));
  Object.keys(T.CAST).forEach(function (id) {
    ['hello', 'back', 'streak', 'where', 'seenAt', 'seenNot', 'again', 'mood', 'gossip', 'wronged', 'confess', 'after'].forEach(function (k) {
      T.CAST[id][k].forEach(function (_, i) {
        var line = T.say(id, k, { you: 'Kalle', streak: 3, item: 'the pie', rand: function () { return i / T.CAST[id][k].length; } }, { who: 'Otto', place: 'the bakery' });
        assert.ok(!/\{\w+\}/.test(line), id + ' ' + k + ': ' + line);
      });
    });
  });
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(R.graceOk(1, 0, 3), 'one missed day');
  assert.ok(!R.graceOk(1, 0, 4), 'two missed days');
  assert.ok(!R.graceOk(10, 6, 12), 'grace used this week');
  assert.ok(R.graceOk(10, 5, 12), 'a week later it is back');
});

console.log(passed + ' tests passed');
