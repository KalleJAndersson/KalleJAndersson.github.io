// Run with: node tests/rules.test.js
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');

var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok  ' + name); }
var BOTH = [R.DIMS.land, R.DIMS.tall];

test('there are 8 stars, each with 4 features and their own evidence', function () {
  assert.strictEqual(R.CELEBS.length, 8);
  var items = {};
  R.CELEBS.forEach(function (c) {
    assert.strictEqual(c.features.length, 4, c.id);
    assert.strictEqual(R.matchCount(Object.assign({}, c.look), c.features), 4, c.id + ' look has all features');
    assert.ok(c.headline && c.crime && c.itemName, c.id);
    assert.ok(!items[c.item], 'evidence is unique'); items[c.item] = 1;
  });
});

test('8 star levels then the gala with all of them', function () {
  assert.strictEqual(R.LEVELS.length, 9);
  R.LEVELS.slice(0, 8).forEach(function (l, i) { assert.strictEqual(l.celebs.length, 1); assert.strictEqual(l.celebs[0], R.CELEBS[i].id); });
  assert.ok(R.LEVELS[8].finale);
  assert.strictEqual(R.LEVELS[8].celebs.length, 8);
});

test('score drops with time and penalties, never below the floor', function () {
  var lv = R.LEVELS[0];
  assert.strictEqual(R.levelScore(lv, 0, 0), 1000);
  assert.strictEqual(R.levelScore(lv, 10, 0), 920);
  assert.strictEqual(R.levelScore(lv, 10, 5), R.levelScore(lv, 15, 0));
  assert.strictEqual(R.levelScore(lv, 9999, 0), 100);
  assert.strictEqual(R.levelScore(R.LEVELS[8], 0, 0), 3000);
});

test('stars: 3 for quick, 1 for slow', function () {
  var lv = R.LEVELS[0];
  assert.strictEqual(R.starsFor(lv, R.levelScore(lv, 20, 0)), 3);
  assert.strictEqual(R.starsFor(lv, R.levelScore(lv, 50, 0)), 2);
  assert.strictEqual(R.starsFor(lv, R.levelScore(lv, 200, 0)), 1);
});

test('same seed gives the same scene', function () {
  var a = R.generateScene(R.LEVELS[2], 99), b = R.generateScene(R.LEVELS[2], 99);
  assert.deepStrictEqual(a.targets, b.targets);
  assert.strictEqual(a.people.length, b.people.length);
});

test('in every scene only the real star has all four features and the evidence', function () {
  R.LEVELS.forEach(function (lv) {
    BOTH.forEach(function (dims) {
      for (var seed = 1; seed <= 15; seed++) {
        var s = R.generateScene(lv, seed * 7919, dims);
        assert.strictEqual(s.targets.length, lv.celebs.length);
        s.people.forEach(function (p) {
          lv.celebs.forEach(function (id) {
            var c = R.CELEB_BY_ID[id];
            if (p.star === id) return;
            assert.ok(R.matchCount(p, c.features) < 4, lv.id + ' someone looks exactly like ' + id);
            assert.notStrictEqual(p.item, c.item, lv.id + ' someone else holds the evidence');
          });
          if (!p.dermot && !p.star) assert.ok(R.matchCount(p, R.DERMOT.features) < 4, 'a Dermot double');
        });
      }
    });
  });
});

test('superfans share the right number of features; the crowd at most one', function () {
  var lv = R.LEVELS[4], c = R.CELEB_BY_ID.max;
  var s = R.generateScene(lv, 4242);
  var fans = s.people.filter(function (p) { return p.fan; });
  assert.ok(fans.length >= lv.decoys - 2);
  fans.forEach(function (p) { assert.strictEqual(R.matchCount(p, c.features), lv.decoyFeatures); });
  s.people.filter(function (p) { return !p.fan && !p.star && !p.dermot; }).forEach(function (p) {
    assert.ok(R.matchCount(p, c.features) <= 1);
  });
});

test('stars and Dermot stay inside the scene and their heads are not covered', function () {
  R.LEVELS.forEach(function (lv) {
    BOTH.forEach(function (dims) {
      for (var seed = 1; seed <= 10; seed++) {
        var s = R.generateScene(lv, seed * 104729, dims);
        assert.ok(s.dermot, 'Dermot is hiding');
        s.targets.concat([s.dermot]).forEach(function (t) {
          assert.ok(t.x > 40 && t.x < s.w - 40 && t.y > lv.top && t.y <= s.h, lv.id + ' in bounds');
          s.people.forEach(function (p) {
            if (p === t) return;
            var ahead = p.y > t.y && p.y - t.y < 34 && Math.abs(p.x - t.x) < 16;
            assert.ok(!ahead, lv.id + ' someone stands in front of ' + (t.star || 'Dermot'));
          });
        });
      }
    });
  });
});

test('tapping the star hits; tapping elsewhere does not', function () {
  var s = R.generateScene(R.LEVELS[0], 5);
  var t = s.targets[0];
  assert.strictEqual(R.starAt(s, t.x, t.y - 25), t);
  assert.strictEqual(R.starAt(s, t.x, t.y - 25, { rex: true }), null);
  assert.strictEqual(R.starAt(s, t.x + 200, t.y - 25), null);
  assert.ok(R.dermotAt(s, s.dermot.x, s.dermot.y - 20));
});

test('the mischief sits near the star', function () {
  R.LEVELS.slice(0, 8).forEach(function (lv) {
    var s = R.generateScene(lv, 77), t = s.targets[0];
    var near = s.critters.filter(function (c) { return !c.trail; });
    assert.strictEqual(near.length, lv.critters.near);
    near.forEach(function (c) { assert.ok(Math.hypot(c.x - t.x, c.y - t.y) < 170, lv.id); });
  });
});

test('the hint circle always contains the star', function () {
  var s = R.generateScene(R.LEVELS[5], 31), t = s.targets[0];
  var rng = R.makeRng(3);
  for (var i = 0; i < 200; i++) {
    var h = R.hintCircle(s, t, rng);
    assert.ok(Math.hypot(h.x - t.x, h.y - (t.y - 24)) < h.r);
  }
});

test('the daily is a harder version of one of the 8 stars, same for everyone', function () {
  var a = R.dailyLevel(123456), b = R.dailyLevel(123456);
  assert.deepStrictEqual(a, b);
  assert.ok(a.daily && a.celebs.length === 1);
  var base = R.levelById(a.id);
  assert.ok(a.count > base.count && a.decoys > base.decoys && a.decoyFeatures === 3);
  var seen = {};
  for (var s = 1; s < 400; s++) seen[R.dailyLevel(s * 2654435761 >>> 0).id] = 1;
  assert.strictEqual(Object.keys(seen).length, 8);
});

test('levels unlock one by one', function () {
  var save = R.freshSave();
  assert.strictEqual(R.unlockedCount(save), 1);
  R.applyRun(save, { levelId: 'zoo', points: 900, stars: 3, wrong: 1, hints: 0 }, '2026-12-17');
  assert.strictEqual(R.unlockedCount(save), 2);
  R.applyRun(save, { levelId: 'zoo', points: 500, stars: 2, wrong: 1, hints: 0 }, '2026-12-17');
  assert.strictEqual(save.levels.zoo.best, 900, 'keeps the best');
  assert.strictEqual(save.levels.zoo.stars, 3);
});

test('badges are earned once and in the right moments', function () {
  var save = R.freshSave();
  var got = R.applyRun(save, { levelId: 'zoo', points: 990, stars: 3, wrong: 0, hints: 0, fastest: 4, dermot: true }, 'd');
  ['first', 'quick', 'clean', 'dermot'].forEach(function (id) { assert.ok(got.indexOf(id) >= 0, id); });
  got = R.applyRun(save, { levelId: 'library', points: 300, stars: 1, wrong: 3, hints: 1, fastest: 60 }, 'd');
  assert.deepStrictEqual(got, []);
  R.LEVELS.forEach(function (l) { R.applyRun(save, { levelId: l.id, points: 900, stars: 3, wrong: 1, hints: 0, fastest: 30 }, 'd'); });
  ['season', 'gala', 'gold'].forEach(function (id) { assert.ok(save.badges[id], id); });
  got = R.applyRun(save, { levelId: 'shop', daily: true, points: 500, stars: 2, wrong: 1, hints: 0, streak: 7 }, 'd');
  ['daily', 'streak3', 'streak7'].forEach(function (id) { assert.ok(got.indexOf(id) >= 0, id); });
  assert.strictEqual(save.levels.library.best, 900, 'daily runs do not touch level bests');
});

test('share line reads well', function () {
  var t = R.shareLine('City Zoo', 'Rex Hammerton', 12.34, 2, 880);
  assert.ok(/Rex Hammerton/.test(t) && /12\.3 s/.test(t) && /⭐⭐/.test(t) && !/⭐⭐⭐/.test(t));
});

console.log(passed + ' tests passed');
