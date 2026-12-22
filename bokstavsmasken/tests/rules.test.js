/* node bokstavsmasken/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var W = require('../js/words.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function each(fn) { W.forEach(function (l) { R.DIFFS.forEach(function (d, i) { fn(l, R.stage(l, i), i, d.name); }); }); }

test('tio banor med unika, små svenska ord', function () {
  assert.strictEqual(W.length, 10);
  W.forEach(function (l) {
    assert.ok(l.items.length >= 15, l.name);
    var pics = l.items.map(function (i) { return i.pic; }), names = l.items.map(function (i) { return i.names[0]; });
    assert.strictEqual(new Set(pics).size, pics.length, l.name);
    assert.strictEqual(new Set(names).size, names.length, l.name);
    l.items.forEach(function (it) { it.names.forEach(function (n) { assert.ok(/^[a-zåäö]+$/.test(n), n); }); });
  });
});

test('varje bana räcker till olika uppdrag på alla nivåer', function () {
  each(function (l, d, di) {
    var p = R.possible(l, d);
    assert.ok(p.length >= 5, l.name + ' ' + R.DIFFS[di].name + ': ' + p.length);
    d.kinds.forEach(function (k) {
      if (!p.some(function (t) { return t.kind === k; })) console.log('   (saknar ' + k + ': ' + l.name + ' ' + R.DIFFS[di].name + ')');
    });
  });
});

test('alla uppdrag är rättvisa: rätt antal, inga dubbletter, inga tveksamma bilder', function () {
  each(function (l, d, di) {
    for (var s = 0; s < 150; s++) {
      R.newRun(l, di, s).rounds.forEach(function (r) {
        var at = l.name + ' ' + R.DIFFS[di].name + ' ' + s;
        assert.strictEqual(r.items.length, d.grid, at);
        assert.strictEqual(new Set(r.items).size, d.grid, at);
        assert.ok(r.answers.length >= d.find[0] && r.answers.length <= d.find[1], at);
        r.items.forEach(function (it) { assert.strictEqual(R.judge(it, r.conds), r.answers.indexOf(it) >= 0, at); });
      });
    }
  });
});

test('bokstäverna slumpas och upprepas inte i onödan', function () {
  each(function (l, d, di) {
    var runs = new Set();
    for (var s = 0; s < 40; s++) {
      var keys = R.newRun(l, di, s).rounds.map(function (r) { return JSON.stringify(r.conds); });
      assert.ok(new Set(keys).size >= 5, l.name + ' ' + R.DIFFS[di].name + ' ' + s);
      runs.add(keys.join());
    }
    assert.ok(runs.size >= 30, l.name + ' ' + R.DIFFS[di].name);
  });
});

test('bokstäverna kommer i tre steg på Lätt och Lagom', function () {
  assert.strictEqual(W.STEPS.join('').split('').sort().join(''), 'abcdefghijklmnopqrstuvwxyzåäö'.split('').sort().join(''));
  var asked = { 1: new Set(), 2: new Set(), 3: new Set() }, before = 1;
  W.forEach(function (l) {
    assert.ok(l.steg >= before, l.name); before = l.steg;
    var ok = W.STEPS.slice(0, l.steg).join('');
    [0, 1].forEach(function (di) {
      for (var s = 0; s < 200; s++) R.newRun(l, di, s).rounds.forEach(function (r) {
        r.conds.forEach(function (c) { asked[l.steg].add(c.letter); assert.ok(ok.indexOf(c.letter) >= 0, l.name + ' ' + c.letter); });
      });
    });
  });
  W.STEPS[0].split('').forEach(function (c) { assert.ok(asked[1].has(c), 'steg 1 ' + c); });
  W.STEPS[1].split('').forEach(function (c) { assert.ok(asked[2].has(c), 'steg 2 ' + c); });
  console.log('   steg 3 frågar också efter: ' + W.STEPS[2].split('').filter(function (c) { return asked[3].has(c); }).join(''));
});

test('å, ä och ö är egna bokstäver', function () {
  assert.ok(!R.fits('ägg', { kind: 'start', letter: 'a' }));
  assert.ok(R.fits('ägg', { kind: 'start', letter: 'ä' }));
  assert.ok(!R.fits('ko', { kind: 'end', letter: 'ö' }));
});

test('fel svar ger en ledtråd och man får försöka igen', function () {
  each(function (l, d, di) {
    var run = R.newRun(l, di, 5);
    while (!run.over) {
      var r = run.rounds[run.at];
      r.items.forEach(function (it) {
        if (r.answers.indexOf(it) < 0) { assert.strictEqual(R.tap(run, it), 'wrong'); assert.ok(R.hint(it, r).length > 10); }
      });
      r.answers.forEach(function (it, i) {
        assert.strictEqual(R.tap(run, it), i === r.answers.length - 1 ? 'done' : 'right');
        assert.strictEqual(R.tap(run, it), null);
        assert.ok(R.marks(it.names[0], r.conds).some(Boolean));
      });
      R.next(run);
    }
    assert.strictEqual(R.stars(run), 1);
  });
});
console.log(passed + ' passed');
