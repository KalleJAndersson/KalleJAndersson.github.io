/* node quilt/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0, SEEDS = 60;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
var all = [];
for (var n = 1; n <= R.LEVELS.length + R.EXTRA.length; n++) for (var s = 1; s <= SEEDS; s++) all.push([n, n * 1000 + s]);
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

test('80 levels and 6 extra; the first 60 are still the ones people have stars on', function () {
  assert.strictEqual(R.LEVELS.length, 80);
  assert.strictEqual(R.EXTRA.length, 6);
  assert.deepStrictEqual(R.LEVELS[0].rules, { shape: 'stripe' });
  assert.deepStrictEqual(R.LEVELS[23].rules, { rot: 'turn', shape: 'diag', bg: 'diag', ink: 'check' });
  assert.deepStrictEqual(R.LEVELS[35].rules, { rot: 'turn', shape: 'snake', bg: 'ring', ink: 'check' });
  assert.strictEqual(3 * (R.LEVELS.length + R.EXTRA.length), 258);
  assert.deepStrictEqual(R.LEVELS[59].rules, { rot: 'turn', shape: 'zigzag', bg: 'spiral', ink: 'blocks' });
});

test('the patterns from quilt 61 on: four in a square, bricks, diamonds, a plus sign', function () {
  function at(n) { var q = quilts[(n - 1) * SEEDS]; return function (r, c) { return q.cells[r * q.c + c].shape; }; }
  var t = at(61), b = at(65), d = at(69), p = at(73);
  assert.ok(t(0, 0) === t(2, 2) && t(0, 1) === t(2, 3) && new Set([t(0, 0), t(0, 1), t(1, 0), t(1, 1)]).size === 4);
  assert.ok((b(0, 0) === b(2, 0) && b(0, 1) === b(1, 0)) || (b(0, 0) === b(0, 2) && b(1, 0) === b(0, 1)));
  assert.ok(d(1, 2) === d(2, 1) && d(2, 1) === d(3, 2) && d(0, 2) === d(1, 1) && d(2, 2) !== d(1, 2));
  assert.ok(p(0, 2) === p(2, 0) && p(2, 0) === p(2, 2) && p(1, 1) === p(0, 1) && p(0, 0) === p(4, 4) && p(0, 0) !== p(1, 1));
});

test('the new patterns: frames, snake, take away, folded in four', function () {
  function rows(n, k) { var q = quilts[(n - 1) * SEEDS], out = []; for (var r = 0; r < q.r; r++) out.push(q.cells.slice(r * q.c, r * q.c + q.c).map(function (x) { return x[k]; })); return out; }
  var f = rows(25, 'shape');
  assert.ok(f[0].concat(f[4]).every(function (v) { return v === f[0][0]; }) && f[1][1] === f[3][3] && f[1][1] !== f[0][0] && f[2][2] !== f[1][1]);
  var s = rows(26, 'shape'), flat = s[0].concat(s[1].slice().reverse(), s[2], s[3].slice().reverse());
  var down = []; for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) down.push(s[c % 2 ? 3 - r : r][c]);
  assert.ok([flat, down].some(function (x) { return x.every(function (v, i) { return v === x[i % 3]; }); }));
  rows(27, 'count').forEach(function (r) { assert.strictEqual(r[0] - r[1], r[2]); });
  var o = rows(29, 'shape');
  assert.deepStrictEqual(o[0], o[4]); assert.deepStrictEqual(o[1], o[3]); assert.deepStrictEqual(o[1], o[1].slice().reverse());
});

test('blocks, upside down, once each, climbing, zigzag, spiral, corner to corner', function () {
  function each(n, k, fn) {
    for (var s = 0; s < SEEDS; s++) {
      var q = quilts[(n - 1) * SEEDS + s];
      fn(function (r, c) { return q.cells[r * q.c + c][k]; }, q);
    }
  }
  each(37, 'shape', function (v) { assert.ok(v(0, 0) === v(1, 1) && v(0, 1) === v(1, 0) && v(0, 0) === v(0, 1) && v(0, 0) !== v(0, 2) && v(2, 2) === v(3, 3)); });
  each(39, 'shape', function (v) { for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) assert.strictEqual(v(r, c), v(3 - r, 3 - c)); });
  each(41, 'shape', function (v) {
    for (var i = 0; i < 4; i++) {
      assert.strictEqual(new Set([0, 1, 2, 3].map(function (c) { return v(i, c); })).size, 4);
      assert.strictEqual(new Set([0, 1, 2, 3].map(function (r) { return v(r, i); })).size, 4);
    }
  });
  each(43, 'count', function (v) { var d = v(0, 1) - v(0, 0); assert.strictEqual(Math.abs(d), 1); for (var r = 0; r < 4; r++) assert.ok(v(r, 1) - v(r, 0) === d && v(r, 2) - v(r, 1) === d); });
  each(45, 'shape', function (v) {
    var up = [0, 1, 2, 3, 4].every(function (r) { return v(r, 0) === v(r, 4) && v(r, 1) === v(r, 3); }), side = [0, 1, 2, 3, 4].every(function (c) { return v(0, c) === v(4, c) && v(1, c) === v(3, c); });
    assert.ok(up || side);
  });
  var way = [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [3, 0], [2, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [2, 1], [2, 2]];
  each(49, 'shape', function (v) {
    assert.ok([0, 1].some(function (turned) {
      return way.every(function (p, i) { var a = way[i % 3]; return turned ? v(p[1], p[0]) === v(a[1], a[0]) : v(p[0], p[1]) === v(a[0], a[1]); });
    }));
  });
  each(51, 'bg', function (v) { for (var r = 0; r < 5; r++) for (var c = 0; c < 5; c++) assert.strictEqual(v(r, c), v(c, r)); });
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
  assert.strictEqual(L.STORIES.length, R.LEVELS.length + R.EXTRA.length);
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
