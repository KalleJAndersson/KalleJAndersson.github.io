/* Run: node ferrytales/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var E = require('../js/engine.js');
var LV = require('../js/levels.js');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function bits(p, kinds) {
  // picks the first not-yet-used passenger of each kind
  var used = 0;
  kinds.forEach(function (k) {
    for (var i = 0; i < p.n; i++) if (p.cast[i] === k && !(used & (1 << i))) { used |= 1 << i; return; }
    throw new Error('no ' + k);
  });
  return used;
}

test('the old riddle takes 7 crossings, as Alcuin found', function () {
  var p = E.prepare(R.levelById('s3'));
  assert.strictEqual(E.solve(p).length, 7);
});

test('every level is solvable in exactly its par, and nothing shorter exists', function () {
  LV.LEVELS.forEach(function (lv) {
    var p = E.prepare(lv);
    var path = E.solve(p);
    assert.ok(path, lv.id + ' has no solution');
    assert.strictEqual(path.length, lv.par, lv.id + ' par ' + lv.par + ' but solver found ' + path.length);
    var end = E.play(p, path);
    assert.ok(end && E.isGoal(p, end), lv.id + ' solution does not finish');
  });
});

test('every level starts calm and needs at least one rule except the first', function () {
  LV.LEVELS.forEach(function (lv, i) {
    var p = E.prepare(lv);
    assert.strictEqual(E.stateTrouble(p, p.startMask), null, lv.id);
    if (i > 0) assert.ok(lv.rules.length || lv.maxWeight, lv.id + ' has no rule');
  });
});

test('level ids are unique and every chapter has six levels', function () {
  var ids = {};
  LV.LEVELS.forEach(function (l) { assert.ok(!ids[l.id], l.id); ids[l.id] = true; });
  LV.CHAPTERS.forEach(function (c) {
    assert.strictEqual(LV.LEVELS.filter(function (l) { return l.chapter === c.id; }).length, 6, c.id);
  });
});

test('the goat eats the cabbage when the farmer leaves', function () {
  var p = E.prepare(R.levelById('s2'));
  var s = E.startState(p);
  var r = E.cross(p, s, bits(p, ['farmer']));
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.reason.t, 'eats');
  assert.strictEqual(r.reason.a, 'goat');
  assert.strictEqual(E.cross(p, s, bits(p, ['farmer', 'goat'])).ok, true);
});

test('the boat needs a rower, and refuses too many or too heavy', function () {
  var p = E.prepare(R.levelById('s3'));
  var s = E.startState(p);
  assert.strictEqual(E.cross(p, s, bits(p, ['goat'])).reason.t, 'rower');
  assert.strictEqual(E.cross(p, s, bits(p, ['farmer', 'goat', 'wolf'])).reason.t, 'seats');
  var q = E.prepare(R.levelById('u3'));
  var r = E.cross(q, E.startState(q), bits(q, ['grandpa', 'girl']));
  assert.strictEqual(r.reason.t, 'weight');
  assert.strictEqual(E.cross(q, E.startState(q), bits(q, ['girl', 'boy'])).ok, true);
});

test('passengers on the other bank cannot board', function () {
  var p = E.prepare(R.levelById('s2'));
  var s = E.cross(p, E.startState(p), bits(p, ['farmer', 'goat'])).state;
  // boat is now on the far bank; the cabbage is still on the near bank
  assert.strictEqual(E.cross(p, s, bits(p, ['farmer', 'cabbage'])).reason.t, 'notHere');
});

test('foxes may not outnumber hens, but a bank with no hens is fine', function () {
  var p = E.prepare(R.levelById('a4'));
  var s = E.startState(p);
  assert.strictEqual(E.cross(p, s, bits(p, ['fox', 'fox'])).ok, true);        // far bank: 2 foxes, no hens
  var r = E.cross(p, s, bits(p, ['hen', 'hen']));                             // near bank: 3 foxes, 1 hen
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.reason.t, 'outnumber');
  assert.strictEqual(r.reason.side, 0);
});

test('a lonely puppy may not be left alone', function () {
  var p = E.prepare(R.levelById('u4'));
  // send everyone but the puppy across in two trips is impossible with weight 2, so test directly
  var mask = bits(p, ['grandpa', 'girl', 'boy']);
  assert.ok(E.stateTrouble(p, mask));
  assert.strictEqual(E.stateTrouble(p, bits(p, ['grandpa', 'girl'])), null);
});

test('a chick is shy of other mothers unless its own mother is there', function () {
  var p = E.prepare(R.levelById('w1'));
  // cast: mother0, mother1, chick0, chick1. Far bank: mother1 + chick0 -> trouble
  var m1 = 1 << 1, c0 = 1 << 2, m0 = 1 << 0;
  var t = E.stateTrouble(p, m1 | c0);
  assert.ok(t);
  assert.strictEqual(t.t, 'shy');
  assert.strictEqual(E.stateTrouble(p, m0 | m1 | c0), null);
  assert.strictEqual(E.stateTrouble(p, c0), null);                       // chick alone is fine
  assert.strictEqual(E.stateTrouble(p, m0 | c0), null);
});

test('every crossing can be rowed back, so a solvable puzzle can never get stuck', function () {
  LV.LEVELS.forEach(function (lv) {
    var p = E.prepare(lv);
    // random walk, checking the puzzle stays solvable
    var s = E.startState(p), seed = 7;
    for (var step = 0; step < 40; step++) {
      var legal = p.moves.filter(function (g) { return E.cross(p, s, g).ok; });
      assert.ok(legal.length, lv.id + ' no legal crossing');
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      var g = legal[seed % legal.length];
      s = E.cross(p, s, g).state;
      assert.ok(E.cross(p, s, g).ok, lv.id + ' could not row back');
      assert.ok(E.solve(p, s), lv.id + ' got stuck');
    }
  });
});

test('stars: par without hints is 3, a little over is 2, anything else 1', function () {
  assert.strictEqual(E.starsFor(7, 7, false), 3);
  assert.strictEqual(E.starsFor(7, 7, true), 2);
  assert.strictEqual(E.starsFor(7, 9, false), 2);
  assert.strictEqual(E.starsFor(7, 10, false), 2);
  assert.strictEqual(E.starsFor(7, 11, false), 1);
  assert.strictEqual(E.starsFor(11, 15, false), 2);
  assert.strictEqual(E.starsFor(11, 16, false), 1);
});

test('progress: stars, gifts and chapter gates', function () {
  var s = R.newSave();
  assert.ok(R.levelOpen(s, 's1'));
  assert.ok(!R.levelOpen(s, 's2'));
  assert.ok(!R.chapterOpen(s, 'summer'));
  var w = R.recordWin(s, 's1', 1, false);
  assert.strictEqual(w.stars, 3);
  assert.strictEqual(s.gifts, 9);
  assert.ok(R.levelOpen(s, 's2'));
  // a worse replay adds nothing
  R.recordWin(s, 's1', 5, true);
  assert.strictEqual(s.stars.s1, 3);
  assert.strictEqual(s.gifts, 9);
  // a better replay adds only the new stars
  var t = R.newSave();
  R.recordWin(t, 's3', 12, true);
  assert.strictEqual(t.stars.s3, 1);
  R.recordWin(t, 's3', 7, false);
  assert.strictEqual(t.stars.s3, 3);
  assert.strictEqual(t.gifts, 9);
  // two stars on every spring level opens summer
  var u = R.newSave();
  LV.LEVELS.filter(function (l) { return l.chapter === 'spring'; }).forEach(function (l) { R.recordWin(u, l.id, l.par, true); });
  assert.strictEqual(R.totalStars(u), 12);
  assert.ok(R.chapterOpen(u, 'summer'));
  assert.ok(R.levelOpen(u, 'u1'));
  assert.ok(u.met.wolf && u.met.bear);
});

test('every chapter can be opened with two stars a level plus some three-star runs', function () {
  var max = 0;
  LV.CHAPTERS.forEach(function (c, i) {
    assert.ok(c.needStars <= max, c.id + ' needs ' + c.needStars + ' of ' + max);
    max += 18;
  });
});

test('village: build, then gifts trickle in and stop at the cap', function () {
  var s = R.newSave();
  s.gifts = 100;
  var t0 = Date.UTC(2026, 11, 16, 8);
  assert.ok(!R.canBuild(s, 'bridge'));
  assert.ok(R.build(s, 'fisher', t0));
  assert.strictEqual(s.gifts, 72);
  assert.ok(!R.build(s, 'fisher', t0));                // only once
  var H = 3600 * 1000;
  assert.strictEqual(R.waiting(s, 'fisher', t0 + 3 * H), 0);
  assert.strictEqual(R.waiting(s, 'fisher', t0 + 9 * H), 2);
  var got = R.collectAll(s, t0 + 9 * H);
  assert.deepStrictEqual(got, [{ id: 'fisher', n: 2 }]);
  assert.strictEqual(s.gifts, 74);
  // the hour already under way is kept
  assert.strictEqual(R.waiting(s, 'fisher', t0 + 12 * H), 1);
  // capped after a long time away
  assert.strictEqual(R.waiting(s, 'fisher', t0 + 100 * H), 3);
});

test('the village costs more than the levels pay, so dailies and buildings matter', function () {
  var cost = R.VILLAGE.reduce(function (a, b) { return a + b.cost; }, 0);
  var fromLevels = LV.LEVELS.length * 3 * R.GIFTS_PER_STAR;
  assert.ok(cost > fromLevels * 2, cost + ' vs ' + fromLevels);
  assert.ok(cost < fromLevels * 5);
});

test('daily puzzles: same for everyone, solvable, 5 to 13 crossings, for a whole year', function () {
  var d = new Date(2026, 0, 1, 12);
  var kinds = {};
  for (var i = 0; i < 366; i++) {
    var key = R.dayKey(d);
    var def = R.dailyPuzzle(key);
    assert.ok(def.daily === key || def.name === 'The Old Riddle Again');
    assert.ok(def.kind, key + ' used the fallback');
    var p = E.prepare(def);
    var path = E.solve(p);
    assert.ok(path, key);
    assert.strictEqual(path.length, def.par, key);
    assert.ok(def.par >= 5 && def.par <= 13, key + ' par ' + def.par);
    kinds[def.kind] = (kinds[def.kind] || 0) + 1;
    d.setDate(d.getDate() + 1);
  }
  ['farm', 'rufus', 'count', 'families', 'family'].forEach(function (k) { assert.ok(kinds[k] > 10, k + ' ' + kinds[k]); });
  assert.deepStrictEqual(R.dailyPuzzle('2026-12-16'), R.dailyPuzzle('2026-12-16'));
});

test('daily streaks grow on consecutive days and reset after a gap', function () {
  var s = R.newSave();
  var a = R.recordDaily(s, '2026-12-14', 99, true);
  assert.strictEqual(a.streak, 1);
  assert.strictEqual(a.gifts, 6);
  var b = R.recordDaily(s, '2026-12-15', 99, true);
  assert.strictEqual(b.streak, 2);
  assert.strictEqual(b.gifts, 8);
  var again = R.recordDaily(s, '2026-12-15', 99, true);
  assert.strictEqual(again.gifts, 0);
  assert.strictEqual(R.currentStreak(s, '2026-12-16'), 2);
  assert.strictEqual(R.currentStreak(s, '2026-12-17'), 2, 'grace day');
  assert.strictEqual(R.currentStreak(s, '2026-12-18'), 0);
  var c = R.recordDaily(s, '2026-12-18', 99, true);
  assert.strictEqual(c.streak, 1);
  assert.strictEqual(R.prevDay('2027-01-01'), '2026-12-31');
  assert.strictEqual(R.prevDay('2026-03-01'), '2026-02-28');
});

test('saves survive a round trip and junk gives a fresh save', function () {
  var s = R.newSave();
  R.recordWin(s, 's1', 1, false);
  var back = R.load(JSON.stringify(s));
  assert.deepStrictEqual(back, s);
  assert.deepStrictEqual(R.load('not json'), R.newSave());
  assert.deepStrictEqual(R.load(null), R.newSave());
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(R.graceOk('2026-12-31', '', '2027-01-02'), 'one missed day');
  assert.ok(!R.graceOk('2026-12-31', '', '2027-01-03'), 'two missed days');
  assert.ok(!R.graceOk('2026-12-31', '2026-12-28', '2027-01-02'), 'grace used this week');
  assert.ok(R.graceOk('2026-12-31', '2026-12-26', '2027-01-02'), 'a week later it is back');
});

console.log('\n' + passed + ' tests passed');
