/* Run: node sandcastle/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function runDay(st) { var n = 0; while (st.phase !== 'done' && n < 400 * 30) { R.step(st); n++; } return R.results(st); }
function rowY(b) { return R.rowForHeight(b) + 0.5; }

test('digging fills the bucket and piling empties it', function () {
  var st = R.createBeach({ day: 1, seed: 1 });
  var s0 = st.sand;
  var got = R.applyDig(st, 50, rowY(0.9), 0.5);
  assert(got > 0 && Math.abs(st.sand - (s0 + got)) < 1e-6);
  var used = R.applyBuild(st, 60, rowY(0.9), 0.5);
  assert(used > 0 && Math.abs(st.sand - (s0 + got - used)) < 1e-6);
  st.sand = 0;
  assert.strictEqual(R.applyBuild(st, 70, rowY(0.9), 0.5), 0, 'no sand, no building');
});

test('towers only go on damp sand, above water, not on top of each other', function () {
  var st = R.createBeach({ day: 1, seed: 2 });
  assert.strictEqual(R.canPlaceTower(st, 50, rowY(1.6)).reason, 'dry');
  assert.strictEqual(R.canPlaceTower(st, 50, R.H - 1).reason, 'water');
  assert(R.placeTower(st, 50, rowY(1.0)).ok);
  assert.strictEqual(R.canPlaceTower(st, 51, rowY(1.0)).reason, 'close');
  st.sand = 0;
  assert.strictEqual(R.canPlaceTower(st, 70, rowY(1.0)).reason, 'sand');
});

test('the tide needs a tower, then runs rise, high, ebb and done', function () {
  var st = R.createBeach({ day: 1, seed: 3 });
  assert.strictEqual(R.startTide(st), false);
  R.placeTower(st, 50, rowY(1.1));
  assert(R.startTide(st));
  var seen = [];
  while (st.phase !== 'done') { R.step(st).forEach(function (e) { if (e.type === 'phase') seen.push(e.phase); }); }
  assert.deepStrictEqual(seen, ['high', 'ebb', 'done']);
  var p = st.params;
  assert(Math.abs(st.t - (p.riseTime + p.highTime + p.ebbTime)) < 0.2);
});

test('water floods over low sand but a wall keeps it out', function () {
  var st = R.createBeach({ day: 1, seed: 4 });
  st.tide = 1.0;
  // a strong, tall ring of packed sand around a dry pocket below the tide
  var y = rowY(0.85), x = 48;
  for (var yy = 0; yy < R.H; yy++) for (var xx = 0; xx < R.W; xx++) {
    var d = Math.max(Math.abs(xx + 0.5 - x), Math.abs(yy + 0.5 - y));
    if (d >= 4 && d < 6) { st.h[yy * R.W + xx] = 1.3; st.pack[yy * R.W + xx] = 1; }
  }
  R.step(st);
  var inside = Math.floor(y) * R.W + x, outside = Math.floor(y) * R.W + x + 12;
  assert.strictEqual(st.flooded[outside], 1, 'open beach below the tide is wet');
  assert.strictEqual(st.flooded[inside], 0, 'inside the ring stays dry');
});

test('a moat calms the waves behind it', function () {
  var a = R.createBeach({ day: 3, seed: 5 }), b = R.createBeach({ day: 3, seed: 5 });
  a.tide = b.tide = 0.9;
  var y = rowY(0.6);
  for (var x = 0; x < R.W; x += 0.5) R.applyDig(b, x, y, 1.0);
  R.step(a); R.step(b);
  var probe = Math.floor(rowY(0.8)) * R.W + 48;
  assert(a.flooded[probe] && b.flooded[probe]);
  assert(b.energy[probe] < a.energy[probe] * 0.5, 'energy ' + b.energy[probe] + ' vs ' + a.energy[probe]);
});

test('sand slides until slopes hold, packed sand stands steeper', function () {
  var st = R.createBeach({ day: 1, seed: 6 });
  var i = Math.floor(rowY(1.5)) * R.W + 30, j = Math.floor(rowY(1.5)) * R.W + 60;
  st.h[i] = 1.3; st.h[j] = 1.3; st.pack[j] = 1;
  for (var k = 0; k < 60; k++) R.step(st);
  assert(st.h[i] < 0.75, 'loose pillar slumps: ' + st.h[i]);
  assert(st.h[j] > st.h[i] + 0.2, 'packed pillar holds better: ' + st.h[j]);
});

test('an undefended tower near the sea falls, a defended one at the same spot lasts longer', function () {
  function play(defend) {
    var st = R.createBeach({ day: 3, seed: 1234 }), y = rowY(0.8), cx = 48;
    st.sand = 99;
    if (defend) {
      for (var x = cx - 9; x <= cx + 9; x += 0.5) R.applyDig(st, x, y + 8, 0.4);
      for (var p = 0; p < 2; p++) for (var x2 = cx - 8; x2 <= cx + 8; x2 += 0.5) { R.applyBuild(st, x2, y + 4, 0.15); R.applyBuild(st, x2, y + 5.5, 0.15); }
      for (var q = 0; q < 3; q++) for (var x3 = cx - 8; x3 <= cx + 8; x3 += 0.5) { R.applyPat(st, x3, y + 4, 0.2); R.applyPat(st, x3, y + 5.5, 0.2); }
      st.sand = 99;
    }
    R.placeTower(st, cx, y); R.startTide(st);
    runDay(st);
    return st.towers[0];
  }
  var bare = play(false), walled = play(true);
  assert(!bare.standing, 'bare tower falls on day 3');
  assert(walled.standing, 'walled tower stands on day 3');
});

test('each day the tide comes in a little higher, and it stays fair', function () {
  var prev = 0;
  for (var d = 1; d <= 12; d++) { var p = R.dayParams(d); assert(p.high >= prev); prev = p.high; assert(p.high + p.amp * 1.25 < 2.0, 'never reaches the dunes'); }
  var safe = R.createBeach({ day: 1, seed: 9 });
  R.placeTower(safe, 48, rowY(1.2)); R.startTide(safe);
  assert.strictEqual(runDay(safe).standing, 1, 'a tower high on the damp sand survives day 1');
});

test('the same seed gives the same day', function () {
  function play() { var st = R.createBeach({ day: 2, seed: 77 }); R.placeTower(st, 48, rowY(0.9)); R.startTide(st); for (var k = 0; k < 2000; k++) R.step(st); return R.castleVolume(st) + ':' + st.shells.length; }
  assert.strictEqual(play(), play());
});

console.log(passed + ' tests passed');
