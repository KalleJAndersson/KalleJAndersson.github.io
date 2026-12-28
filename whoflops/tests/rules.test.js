/* node whoflops/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function runOut(race) { while (!R.over(race)) R.tick(race, 0.05); return race; }

test('levels are the same every time and have one clear answer that the race agrees with', function () {
  for (var n = 1; n <= R.LEVELS; n++) {
    var a = R.makeLevel(n), b = R.makeLevel(n);
    assert.deepStrictEqual(a.lanes, b.lanes);
    var rc = R.recipe(n), t = a.times.slice().sort(function (x, y) { return x - y; });
    var gap = a.mode === 'first' ? t[1] / t[0] : t[3] / t[2];
    assert.ok(gap >= rc.margin - 1e-9, 'level ' + n);
    assert.strictEqual(R.outcome(runOut(R.newRace(a))), a.answer, 'level ' + n);
  }
});

test('no giveaways: the answer is never just the nearest hazard or the fastest runner', function () {
  for (var n = 2; n <= R.LEVELS; n++) {
    var lv = R.makeLevel(n), first = lv.mode === 'first';
    var d = lv.lanes.map(function (l) { return l.hazardAt; }), s = lv.lanes.map(function (l) { return l.speed; });
    assert.notStrictEqual(d[lv.answer], first ? Math.min.apply(null, d) : Math.max.apply(null, d), 'level ' + n);
    assert.notStrictEqual(s[lv.answer], first ? Math.max.apply(null, s) : Math.min.apply(null, s), 'level ' + n);
  }
});

test('glue halves and ice doubles the speed; naps and late starts add their seconds', function () {
  var plain = { speed: 2, hazardAt: 300, zones: [], naps: [], wait: 0 };
  var glue = { speed: 2, hazardAt: 300, zones: [{ from: 100, to: 200, kind: 'slow' }], naps: [], wait: 0 };
  var ice = { speed: 2, hazardAt: 300, zones: [{ from: 100, to: 200, kind: 'fast' }], naps: [], wait: 0 };
  var nap = { speed: 2, hazardAt: 300, zones: [], naps: [150], wait: 2 };
  var v = R.flopTime(plain);
  assert.ok(Math.abs(R.flopTime(glue) - (v + v / 3)) < 1e-9);
  assert.ok(Math.abs(R.flopTime(ice) - (v - v / 6)) < 1e-9);
  assert.ok(Math.abs(R.flopTime(nap) - (v + 2 + R.NAP)) < 1e-9);
});

test('races are long enough to watch and react', function () {
  for (var n = 1; n <= R.LEVELS; n++) {
    var lv = R.makeLevel(n);
    assert.ok(Math.min.apply(null, lv.times) >= 3, 'level ' + n + ' first flop at ' + Math.min.apply(null, lv.times));
  }
});

test('shoves: two per level, push a runner forward, and can change who flops first', function () {
  var saved = 0;
  for (var n = 1; n <= R.LEVELS; n++) {
    var lv = R.makeLevel(n);
    if (lv.mode !== 'first') continue;
    var second = lv.lanes.map(function (l, i) { return i; }).sort(function (a, b) { return lv.times[a] - lv.times[b]; })[1];
    var race = R.newRace(lv);
    R.tick(race, 1);
    var before = race.runners[second].pos;
    assert.ok(R.shove(race, second));
    assert.ok(race.runners[second].pos > before);
    R.shove(race, second);
    assert.ok(!R.shove(race, second), 'only ' + R.SHOVES + ' shoves');
    runOut(race);
    if (R.outcome(race) === second) saved++;
  }
  assert.ok(saved > 0, 'a shove can rescue a near-miss pick');
});

test('stars: 3 with no shoves, one less per shove, at least 1 for a right call', function () {
  assert.deepStrictEqual([0, 1, 2].map(function (u) { return R.starsFor(true, u); }), [3, 2, 1]);
  assert.strictEqual(R.starsFor(false, 0), 0);
  var s = R.freshSave(), lv = R.makeLevel(1);
  R.finishLevel(s, lv, false, 0); assert.strictEqual(s.unlocked, 1);
  R.finishLevel(s, lv, true, 2); assert.strictEqual(s.unlocked, 2); assert.strictEqual(R.starCount(s), 1);
  R.finishLevel(s, lv, true, 0); assert.strictEqual(R.starCount(s), 3);
  R.finishLevel(s, lv, true, 1); assert.strictEqual(R.starCount(s), 3);
});

test('the clock goes on after the last flop, so the result can show', function () {
  var race = runOut(R.newRace(R.makeLevel(1))), t = race.t;
  for (var i = 0; i < 40; i++) R.tick(race, 0.05);
  assert.ok(race.t > t + 1.5);
  assert.strictEqual(race.flops.length, R.LANES);
});

test('rig the race: every level can be won, needs every thing, and is not won by doing nothing', function () {
  for (var n = R.LEVELS + 1; n <= R.TOTAL; n++) {
    var lv = R.makeLevel(n), ways = R.placings(lv.things.length);
    assert.deepStrictEqual(lv.base, R.makeLevel(n).base);
    var good = ways.filter(function (p) { return R.verdict(R.rigged(lv.base, lv.things, p), lv.mode).who === lv.target; });
    assert.ok(good.length >= 1 && good.length <= 3, 'level ' + n + ' has ' + good.length + ' ways');
    assert.ok(good.every(function (p) { return p.indexOf(-1) < 0; }), 'level ' + n + ' can be won with something left over');
    lv.lanes = R.rigged(lv.base, lv.things, lv.solution);
    assert.strictEqual(R.outcome(runOut(R.newRace(lv))), lv.target, 'level ' + n + ' as raced');
  }
});

test('rig the race opens after level 3, and has its own way forward', function () {
  var s = R.freshSave();
  assert.ok(!R.rigOpen(s));
  [1, 2, 3].forEach(function (n) { R.finishLevel(s, R.makeLevel(n), true, 0); });
  assert.ok(R.rigOpen(s));
  R.finishLevel(s, R.makeLevel(61), true, 1);
  assert.strictEqual(s.rig, 62); assert.strictEqual(s.unlocked, 4); assert.strictEqual(R.starCount(s), 11);
  var old = R.grow({ unlocked: 60, stars: { 60: 3 }, plays: 70 });
  assert.strictEqual(old.unlocked, 60); assert.strictEqual(old.rig, 61); assert.ok(old.done);
});

console.log(passed + ' passed');
