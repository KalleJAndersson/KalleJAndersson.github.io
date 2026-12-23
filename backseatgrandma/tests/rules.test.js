/* node backseatgrandma/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// Plays a run. trust(gate, run) gives the side to take; dodge: look out for ghosts.
function play(seed, trust, dodge, maxLaps) {
  var r = R.newRun(seed), log = [];
  while (!r.over && r.lap <= maxLaps) {
    var want = r.x, side = r.call ? trust(r.call, r) : 0;
    if (side) want = side * 0.55;
    if (dodge) {
      var next = null, best = 1;
      r.ghosts.forEach(function (g) { [g.p, g.p + 0.5].forEach(function (m) { var d = m - r.f; if (d >= 0 && d < best) { best = d; next = R.ghostX(g, m); } }); });
      if (next !== null && best < 0.08 && Math.abs(next - want) < 0.5) {
        var a = next - 0.55, b = next + 0.55;
        want = a < -0.8 ? b : b > 0.8 ? a : Math.abs(a - r.x) < Math.abs(b - r.x) ? a : b;
      }
    }
    R.step(r, 1 / 60, want);
    log = log.concat(r.events); r.events = [];
  }
  return { r: r, log: log };
}
var knows = function (g) { return g.free; };
var obeys = function (g) { return g.says; };

test('ghosts never meet the player near a gate, and no two meet at the same place', function () {
  R.SLOTS.forEach(function (p, i) {
    [p, p + 0.5].forEach(function (m) {
      R.GATES.forEach(function (g) { assert.ok(Math.abs(m - g) > 0.05, 'slot ' + p + ' is too close to gate ' + g); });
    });
    R.SLOTS.forEach(function (q, j) { if (i !== j) assert.ok(Math.abs(p - q) > 0.025); });
    assert.ok(p > 0.02 && p < 0.5);
  });
});
test('lap 1 shows all four things once, and exactly one of them mixes her up', function () {
  for (var s = 1; s < 60; s++) {
    var r = R.newRun(s);
    assert.deepStrictEqual(r.gates.map(function (g) { return g.prop; }).sort(), [0, 1, 2, 3]);
    assert.strictEqual(r.gates.filter(function (g) { return g.mixed; }).length, 1);
    r.gates.forEach(function (g) { assert.strictEqual(g.says === g.free, !g.mixed); assert.ok(R.shown(r, g)); });
  }
});
test('every finished lap becomes a ghost that drives where the player drove', function () {
  var out = play(3, knows, true, 3);
  assert.strictEqual(out.r.ghosts.length, 3);
  out.r.ghosts.forEach(function (g) {
    assert.strictEqual(g.rec.length, R.LEN);
    for (var i = 0; i < R.LEN; i++) assert.ok(Math.abs(g.rec[i]) <= 0.8);
  });
  // continuous over the finish line, so it never jumps in front of the player
  var g = out.r.ghosts[0];
  assert.ok(Math.abs(R.ghostAt(g, 0.99999) - R.ghostAt(g, 0)) < 0.001);
});
test('a driver who sits still hits a ghost of themselves', function () {
  var r = R.newRun(5), hits = 0;
  while (!r.over && r.lap < 4) {
    R.step(r, 1 / 60, r.call ? r.call.free * 0.5 : 0);
    r.events.forEach(function (e) { if (e.type === 'crash' && e.what === 'ghost') hits++; });
    r.events = [];
  }
  assert.ok(hits > 0);
});
test('a careful driver who has found her out gets far, one who always obeys does not', function () {
  var good = 0, blind = 0, n = 12;
  for (var s = 1; s <= n; s++) { good += play(s * 77, knows, true, 12).r.lap; blind += play(s * 77, obeys, true, 12).r.lap; }
  console.log('   laps: found her out', (good / n).toFixed(1), ' always obeys', (blind / n).toFixed(1));
  assert.ok(good / n > 10); assert.ok(blind / n < 6);
});
test('the run ends when the hearts are gone', function () {
  var out = play(9, function (g) { return -g.free; }, false, 9);
  assert.ok(out.r.over); assert.strictEqual(out.r.hearts, 0);
  assert.strictEqual(out.log.filter(function (e) { return e.type === 'over'; }).length, 1);
});
console.log(passed + ' passed');
