/* Run: node hanoi/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// Classic recursive solver, used to check the closed-form needle rule.
function solve(n, from, to, via, out) {
  if (n === 0) return;
  solve(n - 1, from, via, to, out);
  out.push([n, from, to]);
  solve(n - 1, via, to, from, out);
}

test('the tower needs 2^64 - 1 moves', function () {
  assert.strictEqual(R.TOTAL_MOVES, Math.pow(2, 64) - 1);
  assert.strictEqual(BigInt(R.TOTAL_MOVES_TEXT.replace(/,/g, '')), (1n << 64n) - 1n);
});

test('needle rule matches the recursive solution for towers of 1 to 9 discs', function () {
  for (var n = 1; n <= 9; n++) {
    var moves = []; solve(n, 0, 2, 1, moves);
    assert.strictEqual(moves.length, Math.pow(2, n) - 1);
    var pos = []; for (var k = 1; k <= n; k++) pos[k] = 0;
    for (var m = 0; m <= moves.length; m++) {
      for (k = 1; k <= n; k++) assert.strictEqual(R.needleOf(k, m, n), pos[k], 'n=' + n + ' m=' + m + ' disc ' + k);
      if (m < moves.length) {
        var mv = moves[m];
        assert.strictEqual(pos[mv[0]], mv[1]);
        pos[mv[0]] = mv[2];
      }
    }
    for (k = 1; k <= n; k++) assert.strictEqual(pos[k], 2);
  }
});

test('the 64-disc tower is never stacked wrong and ends on the last needle', function () {
  var samples = [0, 1, 2, 3, 7, 100, 12345, 1e6 + 3, Math.pow(2, 40) + 17, Math.pow(2, 50) - 1];
  samples.forEach(function (m) {
    var tops = [Infinity, Infinity, Infinity];
    // smaller discs must sit above bigger ones: walk from big to small
    var last = [99, 99, 99];
    for (var k = 64; k >= 1; k--) {
      var p = R.needleOf(k, m);
      assert(k < last[p], 'bigger on smaller at m=' + m);
      last[p] = k;
    }
    void tops;
  });
  for (var k = 1; k <= 64; k++) assert.strictEqual(R.needleOf(k, 0), 0);
});

test('disc k first moves after 2^(k-1) moves', function () {
  assert.strictEqual(R.discsMovedAfter(0), 0);
  assert.strictEqual(R.discsMovedAfter(1), 1);
  assert.strictEqual(R.discsMovedAfter(2), 2);
  assert.strictEqual(R.discsMovedAfter(3), 2);
  assert.strictEqual(R.discsMovedAfter(4), 3);
  for (var k = 1; k <= 64; k++) {
    var m = R.firstMoveOf(k);
    assert.strictEqual(R.discsMovedAfter(m), k, 'disc ' + k);
    if (k > 1 && k < 50) assert.strictEqual(R.discsMovedAfter(m - 1), k - 1);
  }
  assert.strictEqual(R.discsMovedAfter(R.TOTAL_MOVES), 64);
});

test('tapping moves a disc, earns merit and a leaf for each new disc', function () {
  var s = R.newState(0, 1);
  var r = R.tap(s);
  assert.strictEqual(r.moves, 1);
  assert.deepStrictEqual(r.discs, [1]);
  assert.strictEqual(s.merit, 1);
  assert.strictEqual(s.leaves, 1);
  R.tap(s); R.tap(s);
  assert.strictEqual(s.disc, 2);
  assert.strictEqual(s.leaves, 2);
});

test('helpers cost merit, get dearer and move discs over time', function () {
  var s = R.newState(0, 1);
  assert.strictEqual(R.buyHelper(s, 'novice'), 0, 'cannot buy without merit');
  s.merit = 100;
  assert.strictEqual(R.buyHelper(s, 'novice'), 1);
  assert.strictEqual(s.merit, 85);
  assert(R.helperCost(s, 'novice') > 15);
  var before = s.moves;
  R.advance(s, 10);
  assert(s.moves > before);
  var b = R.bulkCost(s, 'novice', 'max');
  assert(b.cost <= s.merit && b.count >= 1);
});

test('crowds of ten or more helpers double their output', function () {
  assert.strictEqual(R.crowdMult(9), 1);
  assert.strictEqual(R.crowdMult(10), 2);
  assert.strictEqual(R.crowdMult(25), 4);
  assert.strictEqual(R.nextCrowdStep(26), 50);
});

test('temple grounds cost leaves and boost the right helpers', function () {
  var s = R.newState(0, 1);
  s.owned.novice = 1; s.owned.elder = 1;
  var nov = R.helperRate(s, 'novice'), eld = R.helperRate(s, 'elder');
  assert.strictEqual(R.build(s, 'teahouse'), false, 'no leaves yet');
  s.leaves = 1;
  assert(R.build(s, 'teahouse'));
  assert.strictEqual(s.leaves, 0);
  assert.strictEqual(R.helperRate(s, 'novice'), nov * 3);
  assert.strictEqual(R.helperRate(s, 'elder'), eld);
  assert.strictEqual(R.build(s, 'teahouse'), false, 'only once');
  s.leaves = 7; R.build(s, 'library');
  assert.strictEqual(R.helperCost(s, 'novice', 0), Math.ceil(15 * 0.75));
});

test('every ground can be bought with the leaves of one tower', function () {
  var sum = R.GROUNDS.reduce(function (a, g) { return a + g.leaves; }, 0);
  assert(sum <= R.DISCS, 'grounds cost ' + sum + ' leaves');
});

test('petting the cat doubles the pace for a while, then it naps', function () {
  var s = R.newState(0, 1);
  s.owned.monk = 1;
  assert.strictEqual(R.petCat(s), false, 'cat is asleep at the start');
  R.advance(s, 25);
  var base = R.movesPerSecond(s);
  assert(R.petCat(s));
  assert.strictEqual(R.movesPerSecond(s), base * 2);
  assert.strictEqual(R.petCat(s), false);
  R.advance(s, R.CAT_SECONDS + 0.01);
  assert.strictEqual(R.catActive(s), false);
  // the boost stops exactly when it ends, even inside one long step
  var t = R.newState(0, 1); t.owned.monk = 1; t.time = 30; t.catReadyAt = 0;
  var perSec = R.movesPerSecond(t);
  R.petCat(t);
  var m0 = t.moves; R.advance(t, 100);
  assert(Math.abs((t.moves - m0) - perSec * 130) < 1e-6);
});

test('pilgrims bring a minute of moves and come back later', function () {
  var s = R.newState(0, 7);
  s.owned.monk = 5;
  assert.strictEqual(R.greetPilgrim(s), null);
  R.advance(s, 41);
  assert(R.pilgrimHere(s));
  var expect = R.pilgrimGift(s);
  var r = R.greetPilgrim(s);
  assert.strictEqual(r.moves, expect);
  assert.strictEqual(R.pilgrimHere(s), false);
  assert(s.pilgrimAt >= s.time + 90 - 1e-9);
  // a missed pilgrim leaves and another is scheduled
  var t = R.newState(0, 7); R.advance(t, 40 + R.PILGRIM_STAY + 1);
  assert(t.pilgrimAt > t.time);
});

test('the koi pond brings pilgrims twice as often', function () {
  var gaps = [], koiGaps = [];
  for (var i = 0; i < 40; i++) {
    var a = R.newState(0, i), b = R.newState(0, i);
    b.built.koi = true;
    a.time = b.time = 100; a.pilgrimAt = b.pilgrimAt = 100;
    R.greetPilgrim(a); R.greetPilgrim(b);
    gaps.push(a.pilgrimAt - 100); koiGaps.push(b.pilgrimAt - 100);
  }
  gaps.forEach(function (g, j) { assert(Math.abs(g / 2 - koiGaps[j]) < 1e-9); });
});

test('moves stop at the last move and the world can start again, twice as fast', function () {
  var s = R.newState(0, 1);
  s.owned.hands = 1000;
  R.advance(s, 1e9);
  assert(s.finished);
  assert.strictEqual(s.moves, R.TOTAL_MOVES);
  assert.strictEqual(s.disc, 64);
  for (var k = 1; k <= 64; k++) assert.strictEqual(R.needleOf(k, Math.pow(2, 64) - 1), 2);
  var n = R.newKalpa(s);
  assert.strictEqual(n.kalpa, 1);
  assert.strictEqual(n.moves, 0);
  assert.strictEqual(R.kalpaMult(n), 2);
});

test('saves round-trip and bad saves are refused', function () {
  var s = R.newState(0, 3);
  s.merit = 500; R.buyHelper(s, 'novice', 3); s.leaves = 3; R.build(s, 'teahouse');
  var back = R.deserialize(R.serialize(s));
  assert.strictEqual(back.owned.novice, 3);
  assert.strictEqual(back.built.teahouse, true);
  assert.strictEqual(back.merit, s.merit);
  assert.strictEqual(R.deserialize('not json'), null);
  assert.strictEqual(R.deserialize('{"version":99}'), null);
});

test('time away is capped at eight hours', function () {
  var s = R.newState(0, 1);
  s.owned.novice = 1;
  s.lastTick = 0;
  var r = R.catchUp(s, 48 * 3600 * 1000);
  assert.strictEqual(r.seconds, R.OFFLINE_CAP_SECONDS);
});

test('balance: an active first tower takes about an hour, an idle one a bit longer', function () {
  var active = sim.run(3, 4, 0, true);
  assert(active.finished, 'active bot finished');
  var min = active.finishedAfter / 60;
  assert(min > 45 && min < 110, 'active run took ' + min.toFixed(1) + ' min');
  var idle = sim.run(0, 4, 0, true);
  assert(idle.finished && idle.finishedAfter >= active.finishedAfter, 'idle run is not faster than active');
  var second = sim.run(3, 4, 1, true);
  assert(second.finishedAfter < active.finishedAfter, 'second world is faster');
});

console.log(passed + ' tests passed');
