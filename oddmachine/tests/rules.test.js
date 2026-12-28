/* node oddmachine/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function rightOne(run) { return run.options.findIndex(function (o) { return R.same(o, run.q.y); }); }

test('every machine keeps finding fair questions with four different answers', function () {
  assert.strictEqual(R.LEVELS.length, 30);
  R.LEVELS.forEach(function (l, i) {
    for (var seed = 1; seed <= 200; seed++) {
      var run = R.newRun(i, seed), name = 'level ' + (i + 1) + ' seed ' + seed, k = 0;
      while (!run.over) {
        assert.strictEqual(run.options.length, 4, name);
        assert.strictEqual(new Set(run.options.map(JSON.stringify)).size, 4, name);
        assert.ok(rightOne(run) >= 0, name);
        // two misses first, then all right: the longest a level can go
        R.answer(run, k++ < 2 ? (rightOne(run) + 1) % 4 : rightOne(run));
        if (!run.over) assert.ok(R.ask(run), name + ' ran out of questions');
      }
      assert.strictEqual(R.stars(run), 1);
    }
  });
});

test('drawings fit: at most six things in a group', function () {
  R.LEVELS.forEach(function (l, i) {
    for (var seed = 1; seed <= 40; seed++) R.newRun(i, seed).all.forEach(function (e) {
      if (e.y.k === 'thing') assert.ok(e.y.n >= 1 && e.y.n <= 6, 'level ' + (i + 1));
    });
  });
});

test('the same seed gives the same machine run', function () {
  assert.deepStrictEqual(R.newRun(4, 9).options, R.newRun(4, 9).options);
});

test('three misses break the machine', function () {
  var run = R.newRun(0, 3);
  for (var n = 0; n < 3; n++) { R.answer(run, (rightOne(run) + 1) % 4); if (!run.over) R.ask(run); }
  assert.ok(run.over);
  assert.strictEqual(R.stars(run), 0);
});

test('extra machines: fair questions, five right in a row, and one miss ends it', function () {
  assert.strictEqual(R.EXTRA.length, 6);
  R.EXTRA.forEach(function (l, i) {
    for (var seed = 1; seed <= 200; seed++) {
      var run = R.newRun(30 + i, seed), name = 'X' + (i + 1) + ' seed ' + seed;
      assert.strictEqual(run.level, l);
      for (var n = 0; n < 5; n++) {
        assert.ok(!run.over, name);
        assert.strictEqual(new Set(run.options.map(JSON.stringify)).size, 4, name);
        R.answer(run, rightOne(run));
        if (!run.over) assert.ok(R.ask(run), name + ' ran out of questions');
      }
      assert.ok(run.over && run.right === 5, name);
    }
  });
  var bad = R.newRun(30, 3);
  R.answer(bad, (rightOne(bad) + 1) % 4);
  assert.ok(bad.over);
});
test('feeding: whatever the player tries, a fair question comes after a few bites', function () {
  R.LEVELS.concat(R.EXTRA).forEach(function (l, i) {
    for (var seed = 1; seed <= 60; seed++) {
      var run = R.newFeed(i, seed), n = 0, name = 'level ' + (i + 1) + ' seed ' + seed;
      assert.strictEqual(run.all.length, 1);
      while (run.feeding) { assert.strictEqual(run.menu.length, 3, name); assert.ok(run.left > 0, name); assert.ok(R.feed(run, seed % 3)); n++; }
      assert.ok(n >= l.ex - 1 && n <= l.ex + 1, name + ' took ' + n); assert.ok(run.q && run.options.length === 4 && rightOne(run) >= 0, name);
    }
  });
});
test('backwards: exactly one of the four things gives the result', function () {
  var asked = 0;
  R.LEVELS.forEach(function (l, i) {
    for (var seed = 1; seed <= 30; seed++) {
      var run = R.newRun(i, seed);
      if (!R.askBack(run)) continue;
      asked++; assert.ok(!l.order); assert.strictEqual(run.options.length, 4);
      var fit = run.options.filter(function (o) { return R.same(l.run(o, null, 0), run.q.y); });
      assert.deepStrictEqual(fit, [run.q.x], 'level ' + (i + 1));
      assert.ok(R.answer(run, run.options.indexOf(run.q.x)));
    }
  });
  assert.ok(asked > 400, 'asked ' + asked);
});
console.log(passed + ' passed');
