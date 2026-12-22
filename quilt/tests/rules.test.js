/* node quilt/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0, SEEDS = 60;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
var all = [];
for (var n = 1; n <= R.LEVELS.length; n++) for (var s = 1; s <= SEEDS; s++) all.push([n, n * 1000 + s]);
var quilts = all.map(function (x) { return R.newQuilt(x[0], x[1]); });

test('every level can always be made', function () {
  quilts.forEach(function (q, i) { assert.ok(q, 'level ' + all[i][0] + ' seed ' + all[i][1]); });
});

test('the same seed gives the same quilt', function () {
  assert.deepStrictEqual(R.newQuilt(16, 5), R.newQuilt(16, 5));
  assert.notDeepStrictEqual(R.newQuilt(16, 5), R.newQuilt(16, 6));
});

test('every hole has exactly one answer among different options', function () {
  quilts.forEach(function (q) {
    if (q.spec.moth) return;
    assert.ok(R.fair(q));
    q.holes.forEach(function (h) {
      var o = q.options[h];
      assert.strictEqual(o.length, q.spec.opts);
      assert.strictEqual(o.filter(function (x) { return R.same(x, q.cells[h]); }).length, 1);
      assert.strictEqual(new Set(o.map(function (x) { return JSON.stringify(x); })).size, o.length);
      o.forEach(function (x) { assert.ok(x.count >= 1 && x.count <= 5); });
    });
  });
});

test('a moth quilt has exactly one spoiled patch', function () {
  quilts.forEach(function (q) {
    if (!q.spec.moth) return;
    assert.deepStrictEqual(R.suspects(q), [q.moth]);
    assert.ok(!R.same(q.cells[q.moth], q.real));
  });
});

test('sewing and spotting', function () {
  quilts.forEach(function (q) {
    if (q.spec.moth) {
      assert.ok(!R.spot(q, (q.moth + 1) % q.cells.length) && !q.done);
      assert.ok(R.spot(q, q.moth) && q.done);
      return;
    }
    q.holes.forEach(function (h) {
      q.options[h].forEach(function (o, i) { if (!R.same(o, q.cells[h])) assert.ok(!R.sew(q, h, i)); });
      q.options[h].some(function (o, i) { return R.sew(q, h, i); });
    });
    assert.ok(q.done);
  });
});

var L = require('../js/lines.js'), G = require('../js/grandma.js');
var KINDS = ['right', 'wrong', 'wrongMoth', 'win', 'winMessy', 'lose', 'late', 'idle'];

test('five grandmas, each with at least 20 lines of her own, and no line twice anywhere', function () {
  var seen = {};
  function check(l, max) {
    var full = G.fill(l, 'sweetheart');
    assert.ok(full.length <= max, full.length + ': ' + full);
    assert.ok(!seen[l], l); seen[l] = true;
  }
  assert.strictEqual(L.TEMPERS.length, 5);
  assert.strictEqual(L.STORIES.length, R.LEVELS.length);
  L.STORIES.forEach(function (l) { check(l, 64); });
  L.TEMPERS.forEach(function (t, i) {
    var n = 0;
    KINDS.concat(t.start ? ['start'] : []).forEach(function (k) {
      assert.ok(t[k].length, t.id + ' ' + k);
      t[k].forEach(function (l) { check(l, /^(win|lose|late)/.test(k) ? 84 : 68); n++; });
    });
    assert.ok(n >= 20, t.id + ' has ' + n);
    assert.ok(t.start || i < 3);
    ['win', 'winMessy', 'lose'].forEach(function (k) { assert.ok(t.titles[k]); });
    assert.ok(t.hello && t.name && t.treats.length && t.pets.length > 1);
  });
});

test('she says everything once before she repeats herself, in every temper', function () {
  assert.strictEqual(G.temper(), 1, 'sweet from the start');
  for (var n = 1; n <= 5; n++) {
    assert.strictEqual(G.temper(n), n);
    KINDS.concat('start').forEach(function (k) {
      assert.ok(G.face(G.look(k)).indexOf('undefined') < 0);
      var all = L.TEMPERS[n - 1][k];
      if (!all) return;
      // With the nickname taken out again, so that lines can be compared.
      var said = all.map(function () { var l = G.say(k); L.TEMPERS[n - 1].pets.forEach(function (p) { l = l.replace(new RegExp(p, 'i'), '#'); }); return l; });
      assert.strictEqual(new Set(said).size, all.length);
      assert.ok(G.say(k));
    });
  }
  G.temper(9); assert.strictEqual(G.temper(), 5, 'nonsense is ignored');
  G.temper(1);
});

test('Grandma uses the player\'s name, or a nickname when there is none', function () {
  assert.strictEqual(G.fill('Never mind, {you}!', 'Kalle'), 'Never mind, Kalle!');
  assert.strictEqual(G.fill('{You} is!', '$& <b>'), '$& <b> is!');
  for (var n = 1; n <= 5; n++) {
    G.temper(n);
    assert.ok(L.TEMPERS[n - 1].pets.indexOf(G.fill('{you}', '')) >= 0);
    assert.ok(/^[A-Z]/.test(G.fill('{You}', '')));
  }
  G.temper(1);
});

console.log(passed + ' passed');
