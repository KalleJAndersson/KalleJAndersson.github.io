/* node oneplank/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var LV = require('../js/levels.js');
var n = 0;
function test(name, f) { f(); n++; console.log('ok', name); }

test('every level can be crossed with every piece', function () {
  assert.strictEqual(LV.LEVELS.length, 24);
  LV.LEVELS.forEach(function (lv) {
    var j = R.judge(lv, lv.sol);
    assert.ok(j.crossed, lv.id);
    assert.strictEqual(j.left, 0, lv.id);
    assert.strictEqual(j.stars, 3);
    assert.deepStrictEqual(lv.sol.map(function (p) { return p.shape; }), lv.bag, lv.id + ' solution is in bag order');
    lv.sol.forEach(function (p, i) { assert.ok(R.canPlace(lv, lv.sol, p, i), lv.id + ' piece ' + i + ' fits'); });
  });
});

test('chapters list every level once', function () {
  var ids = [].concat.apply([], LV.CHAPTERS.map(function (c) { return c.levels; }));
  assert.deepStrictEqual(ids, LV.LEVELS.map(function (l) { return l.id; }));
});

test('an empty bridge drops the walker in the first gap', function () {
  var lv = LV.LEVELS[0], placed = lv.bag.map(function () { return null; });
  var j = R.judge(lv, placed);
  assert.ok(!j.crossed);
  assert.strictEqual(j.fallAt, 2);
  assert.strictEqual(j.left, 1);
  assert.strictEqual(j.stars, 0);
});

test('leftovers cost stars', function () {
  assert.strictEqual(R.starsFor(true, 0), 3);
  assert.strictEqual(R.starsFor(true, 1), 2);
  assert.strictEqual(R.starsFor(true, 4), 1);
  assert.strictEqual(R.starsFor(false, 0), 0);
  // level 3: the road alone crosses, but the post is left over
  var lv = LV.LEVELS[2], placed = [lv.sol[0], null];
  var j = R.judge(lv, placed);
  assert.ok(j.crossed); assert.strictEqual(j.left, 1); assert.strictEqual(j.stars, 2);
});

test('a plank held at one end tips, held under the middle balances', function () {
  var lv = { map: [
    'S      G',
    '#......#',
    '#......#',
    '#..#...#',
    '########'] };
  // plank of 3 over the stump at x=3: middle on the stump -> stands
  assert.deepStrictEqual(R.stability(lv, [{ shape: 'p3', rot: 0, x: 2, y: 2 }]), [true]);
  // stump under one end -> tips
  assert.deepStrictEqual(R.stability(lv, [{ shape: 'p3', rot: 0, x: 3, y: 2 }]), [false]);
  // plank of 2 over the stump: off centre -> tips
  assert.deepStrictEqual(R.stability(lv, [{ shape: 'p2', rot: 0, x: 3, y: 2 }]), [false]);
  // a post on the stump, a plank balanced on the post
  assert.deepStrictEqual(R.stability(lv, [{ shape: 'p3', rot: 0, x: 2, y: 1 }, { shape: 'c', rot: 0, x: 3, y: 2 }]), [true, true]);
  // floating
  assert.deepStrictEqual(R.stability(lv, [{ shape: 'c', rot: 0, x: 5, y: 1 }]), [false]);
  // a big box needs both columns held
  assert.deepStrictEqual(R.stability(lv, [{ shape: 'b', rot: 0, x: 3, y: 1 }]), [false]);
});

test('pieces cannot overlap rock, river, sky or each other', function () {
  var lv = LV.LEVELS[1];
  assert.ok(!R.canPlace(lv, [], { shape: 'p2', rot: 0, x: 0, y: 3 }, -1), 'rock');
  assert.ok(!R.canPlace(lv, [], { shape: 'p2', rot: 0, x: 2, y: 1 }, -1), 'sky');
  var I = R.info(lv);
  assert.ok(!R.canPlace(lv, [], { shape: 'c', rot: 0, x: 3, y: I.rows - 1 }, -1), 'river');
  var a = { shape: 'p3', rot: 0, x: 1, y: 3 };
  assert.ok(R.canPlace(lv, [a], a, 0));
  assert.ok(!R.canPlace(lv, [a], { shape: 'p2', rot: 1, x: 2, y: 3 }, -1));
});

test('daily bridges are the same for everyone and always solvable', function () {
  var a = R.dailyLevel('2026-12-18'), b = R.dailyLevel('2026-12-18');
  assert.deepStrictEqual(a.map, b.map); assert.deepStrictEqual(a.bag, b.bag);
  var d = new Date(Date.UTC(2026, 11, 18));
  for (var i = 0; i < 120; i++) {
    var k = new Date(d.getTime() + i * 86400000).toISOString().slice(0, 10);
    var lv = R.dailyLevel(k);
    assert.ok(lv, k);
    var j = R.judge(lv, lv.sol);
    assert.ok(j.crossed && j.left === 0, k);
    assert.ok(lv.bag.length >= 4 && lv.bag.length <= 13, k + ' has ' + lv.bag.length);
    assert.ok(lv.map[0].length <= 10, k + ' fits a phone');
  }
  assert.notDeepStrictEqual(R.dailyLevel('2026-12-19').map, a.map);
});

test('daily score and streak with one grace day a week', function () {
  assert.strictEqual(R.dailyScore(0, 0, 0, 10), 0);
  assert.strictEqual(R.dailyScore(3, 0, 0, 10), 1290);
  assert.strictEqual(R.dailyScore(2, 1, 1, 400), 650);
  var d = R.freshSave().daily;
  R.recordDaily(d, '2026-12-18', 900);
  R.recordDaily(d, '2026-12-19', 900);
  assert.strictEqual(d.streak, 2);
  R.recordDaily(d, '2026-12-19', 1200);           // a retry raises the best, not the streak
  assert.strictEqual(d.streak, 2); assert.strictEqual(d.scores['2026-12-19'], 1200);
  assert.strictEqual(R.streakNow(d, '2026-12-21'), 2); // one missed day is forgiven
  R.recordDaily(d, '2026-12-21', 800);
  assert.strictEqual(d.streak, 3);
  R.recordDaily(d, '2026-12-23', 800);            // a second miss in the same week is not
  assert.strictEqual(d.streak, 1);
  assert.strictEqual(d.best, 3);
  assert.strictEqual(R.streakNow(d, '2026-12-26'), 0);
});

test('badges', function () {
  var s = R.freshSave();
  assert.deepStrictEqual(R.newBadges(s, LV.LEVELS, LV.CHAPTERS), []);
  s.stats.crossings = 1; s.stats.perfect = 1; s.stats.fastest = 12;
  assert.deepStrictEqual(R.newBadges(s, LV.LEVELS, LV.CHAPTERS).sort(), ['first', 'perfect', 'quick']);
  LV.CHAPTERS[0].levels.forEach(function (id) { s.stars[id] = 3; });
  assert.deepStrictEqual(R.newBadges(s, LV.LEVELS, LV.CHAPTERS), ['brook']);
  assert.deepStrictEqual(R.newBadges(s, LV.LEVELS, LV.CHAPTERS), []);
});

test('share text', function () {
  var t = R.shareText('Bridge 4', 2, 1, 75, 0, 'u');
  assert.ok(/⭐⭐☆/.test(t) && /1 left over/.test(t) && /1:15/.test(t));
});

console.log(n + ' tests passed');
