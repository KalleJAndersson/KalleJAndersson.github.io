/* node tiokompisarna/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function each(seeds, fn) {
  R.LEVELS.forEach(function (l) { R.DIFFS.forEach(function (d, di) { for (var s = 0; s < seeds; s++) fn(R.newRun(l, di, s), l, d, l.name + ' ' + d.name + ' ' + s); }); });
}
function key(a, b) { return Math.max(a, b) + '-' + Math.min(a, b); }

test('hus för 5 till 10, fest, slump och tiokompisarna i ordning', function () {
  assert.deepStrictEqual(R.LEVELS.map(function (l) { return l.n; }), [5, 6, 7, 8, 9, 10, 10, 10]);
  assert.deepStrictEqual(R.pairs(10), [[9, 1], [8, 2], [7, 3], [6, 4], [5, 5]]);
});

test('varje uppdrag har exakt ett rätt svar, eller går att para ihop helt', function () {
  each(200, function (run, l, d, at) {
    run.rounds.forEach(function (r) {
      if (r.kind === 'pairs') {
        assert.strictEqual(r.cards.length, r.need * 2, at);
        var left = r.cards.slice();
        while (left.length) { var i = left.indexOf(r.n - left.shift()); assert.ok(i >= 0, at); left.splice(i, 1); }
        return;
      }
      assert.strictEqual(R.sum(r.given) + r.answer, r.n, at);
      r.given.concat(r.options).forEach(function (v) { assert.ok(v >= 1 && v <= 9, at); });
      assert.strictEqual(new Set(r.options).size, r.options.length, at);
      assert.strictEqual(r.options.filter(function (v) { return v === r.answer; }).length, 1, at);
      assert.strictEqual(r.options.length, Math.min(d.options, Math.max(3, r.n - 1)), at);
    });
  });
});

test('en omgång går igenom alla kompispar', function () {
  each(200, function (run, l, d, at) {
    if (l.random) return;
    var seen = new Set();
    if (l.fest) run.rounds[2].cards.forEach(function (v) { seen.add(key(v, l.n - v)); });
    else run.rounds.forEach(function (r) { if (r.kind !== 'pairs') seen.add(key(r.answer, l.n - r.answer)); });
    assert.strictEqual(seen.size, R.pairs(l.n).length, at);
  });
});

test('samma uppdrag kommer inte två gånger i rad', function () {
  each(200, function (run, l, d, at) {
    for (var i = 1; i < run.rounds.length; i++) {
      var a = run.rounds[i - 1], b = run.rounds[i];
      if (b.kind !== 'pairs') assert.ok(a.kind !== b.kind, at);
      if (b.kind !== 'pairs') assert.notStrictEqual(key(a.answer, a.n - a.answer), key(b.answer, b.n - b.answer), at);
    }
  });
});

test('Slumphuset har alla tal 5 till 10 i olika ordning', function () {
  var orders = new Set(), l = R.LEVELS[R.LEVELS.length - 1];
  assert.ok(l.random);
  for (var s = 0; s < 200; s++) {
    var ns = R.newRun(l, s % 3, s).rounds.map(function (r) { return r.n; });
    assert.deepStrictEqual(ns.slice().sort(function (a, b) { return a - b; }), [5, 6, 7, 8, 9, 10]);
    orders.add(ns.join());
  }
  assert.ok(orders.size > 100);
});

test('tre kompisar finns bara på Klurig', function () {
  var three = 0;
  each(20, function (run, l, d) { run.rounds.forEach(function (r) { if (r.given && r.given.length > 1) { three++; assert.strictEqual(d.id, 'klurig'); } }); });
  assert.ok(three > 0);
});

test('ledtråden säger vad det blev och sedan hur man räknar vidare', function () {
  assert.strictEqual(R.hint([7, 2], 10), '7 och 2 blir 9. Det fattas 1.');
  assert.strictEqual(R.hint([7, 5], 10), '7 och 5 blir 12. Det är 2 för mycket.');
  assert.strictEqual(R.hint([7, 5], 10, true), 'Räkna vidare från 7: 8, 9, 10. Hur många steg?');
  assert.strictEqual(R.hint([2, 3, 1], 10), '2, 3 och 1 blir 6. Det fattas 4.');
});

test('fel svar går att rätta till och alla omgångar går att klara', function () {
  each(20, function (run, l, d, at) {
    while (!run.over) {
      var r = run.rounds[run.at], before = run.at;
      assert.ok(R.ask(r).length > 5 && !/(sex|6|sju|7)kompis/i.test(R.ask(r)), at);
      R.next(run); assert.strictEqual(run.at, before, at);
      if (r.kind === 'pairs') {
        var bad = r.cards.findIndex(function (v, i) { return i && v + r.cards[0] !== r.n; });
        if (bad > 0) assert.strictEqual(R.match(run, 0, bad), 'wrong', at);
        assert.strictEqual(R.match(run, 0, 0), null, at);
        while (!run.solved) {
          var i = r.cards.findIndex(function (v, k) { return r.gone.indexOf(k) < 0; });
          var j = r.cards.findIndex(function (v, k) { return k !== i && r.gone.indexOf(k) < 0 && v + r.cards[i] === r.n; });
          assert.ok(/right|done/.test(R.match(run, i, j)), at);
          assert.strictEqual(R.match(run, i, j), null, at);
        }
      } else {
        r.options.forEach(function (v) { if (v !== r.answer) assert.strictEqual(R.answer(run, v), 'wrong', at); });
        assert.strictEqual(R.answer(run, r.answer), 'done', at);
        assert.strictEqual(R.answer(run, r.answer), null, at);
      }
      R.next(run);
    }
    assert.ok(R.stars(run) < 3 || l.fest, at);
  });
});
console.log(passed + ' passed');
