/* Run: node snailderby/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// Average return of one seed on a runner picked by `choose`, over many races.
function averageReturn(owned, choose, n) {
  var s = R.newState(11);
  s.champion = null;
  owned.forEach(function (id) { s.owned[id] = true; });
  var back = 0;
  for (var i = 0; i < n; i++) {
    R.newRace(s);
    var k = choose(s, i);
    R.startRace(s);
    if (s.race.order[0] === k) back += s.race.runners[k].odds;
  }
  return back / n;
}

test('win chances add up to one and favour the stronger snail', function () {
  var p = R.winChances([10, 10, 20]);
  assert.ok(Math.abs(p[0] + p[1] + p[2] - 1) < 1e-12);
  assert.ok(p[2] > p[0] * 7.9 && p[2] < p[0] * 8.1);   // 2^K with K = 3
});

test('track preference and mood change strength', function () {
  var r = { speed: 10, pref: 'wet', mood: 'perky' };
  assert.ok(Math.abs(R.strength(r, 'wet') - 10 * 1.3 * 1.25) < 1e-9);
  assert.ok(Math.abs(R.strength(r, 'dry') - 10 * 0.75 * 1.25) < 1e-9);
  r.mood = 'grumpy';
  assert.ok(Math.abs(R.strength(r, 'damp') - 8) < 1e-9);
});

test('the race order follows the true win chances', function () {
  var s = R.newState(3); s.champion = null;
  var n = 30000, expected = 0, hits = 0;
  for (var i = 0; i < n; i++) {
    R.newRace(s);
    expected += s.race.runners[0].p;
    R.startRace(s);
    if (s.race.order[0] === 0) hits++;
    assert.strictEqual(s.race.order.length, R.FIELD);
  }
  assert.ok(Math.abs(hits - expected) / n < 0.01, hits + ' vs ' + expected);
});

test('betting blind loses about the frog\'s cut', function () {
  var ret = averageReturn([], function (s, i) { return i % R.FIELD; }, 40000);
  assert.ok(ret > 0.8 && ret < 0.92, 'blind return ' + ret);
});

test('the notebook is a real edge: each piece of knowledge raises the return', function () {
  var pick = function (s) { return R.bestValue(s).index; };
  var none = averageReturn([], pick, 30000);
  var pref = averageReturn(['formbook'], pick, 30000);
  var both = averageReturn(['formbook', 'whisperer'], pick, 30000);
  assert.ok(none < 0.95, 'no info ' + none);
  assert.ok(pref > 1.2, 'form book ' + pref);
  assert.ok(both > pref + 0.1, 'both ' + both);
});

test('odds are tidy and within limits', function () {
  var s = R.newState(5);
  for (var i = 0; i < 500; i++) {
    R.newRace(s);
    s.race.runners.forEach(function (r) {
      assert.ok(r.odds >= 1.2 && r.odds <= 50);
      assert.ok(Math.abs(r.odds * 10 - Math.round(r.odds * 10)) < 1e-9);
    });
  }
});

test('bets take seeds, respect the cap and pay out by the odds', function () {
  var s = R.newState(9);
  s.champion = null; s.stable = [];   // no purse or stable income muddling the sums
  R.newRace(s);
  s.seeds = 1e6;
  assert.ok(R.placeBet(s, 2, 1e6));
  assert.strictEqual(s.bet.stake, R.TIERS[0].cap);
  assert.strictEqual(s.seeds, 1e6 - R.TIERS[0].cap);
  assert.ok(R.placeBet(s, 1, 100));                    // change of mind refunds the first
  assert.strictEqual(s.seeds, 1e6 - 100);
  assert.ok(R.cancelBet(s));
  assert.strictEqual(s.seeds, 1e6);
  // win and loss
  R.placeBet(s, 0, 100);
  R.startRace(s);
  s.race.order = [0, 1, 2, 3, 4];
  var before = s.seeds;
  var events = R.tick(s, s.race.t + 1e-6);
  assert.ok(events.some(function (e) { return e.type === 'finish'; }));
  assert.strictEqual(s.seeds - before, Math.floor(100 * s.race.runners[0].odds));
  assert.strictEqual(s.streak, 1);
});

test('no bets once the bell has rung', function () {
  var s = R.newState(4);
  R.ringBell(s);
  assert.strictEqual(s.race.phase, 'racing');
  assert.strictEqual(R.placeBet(s, 0, 5), false);
});

test('the race cycle runs paddock, racing, result, new race', function () {
  var s = R.newState(8), phases = [];
  for (var i = 0; i < 400; i++) {
    R.tick(s, 0.1);
    if (phases[phases.length - 1] !== s.race.phase) phases.push(s.race.phase);
  }
  assert.deepStrictEqual(phases.slice(0, 5), ['paddock', 'racing', 'done', 'paddock', 'racing']);
});

test('neighbours top you up so you are never stuck', function () {
  var s = R.newState(2);
  s.champion = null; s.stable = [];
  R.newRace(s);
  s.seeds = 0;
  var ev = R.tick(s, 30);
  assert.ok(s.seeds >= R.allowance(s));
  assert.ok(ev.some(function (e) { return e.type === 'allowance'; }));
});

test('breeding stays within the bloodline and eggs hatch', function () {
  var s = R.newState(6);
  s.owned.burrow = true; s.owned.hutch2 = true;
  s.seeds = 1e9;
  assert.ok(R.buyEgg(s));
  for (var i = 0; i < 40 && s.eggs.length; i++) R.ringBell(s), R.tick(s, 20);
  assert.strictEqual(s.stable.length, 2);
  var a = s.stable[0], b = s.stable[1];
  assert.ok(R.breed(s, a.id, b.id));
  var egg = s.eggs[0];
  assert.ok(egg.genes <= R.bloodline(s) + 1e-9);
  assert.strictEqual(R.breed(s, a.id, b.id), false, 'no free hutch');
});

test('saves round-trip', function () {
  var s = R.newState(12);
  s.seeds = 12345; s.owned.formbook = true;
  var t = R.deserialize(R.serialize(s));
  assert.strictEqual(t.seeds, 12345);
  assert.strictEqual(t.owned.formbook, true);
  assert.deepStrictEqual(t.race.runners, s.race.runners);
});

test('offline earnings are capped at 8 hours', function () {
  var s = R.newState(1);
  var per = R.incomePerSecond(s);
  var got = R.offline(s, 48 * 3600);
  assert.ok(Math.abs(got - per * 8 * 3600) < 1e-6);
});

test('balance: an active bot wins the Moonlight Derby in 40 to 100 minutes', function () {
  var times = [];
  [1, 2, 3, 4, 5].forEach(function (seed) {
    var res = sim.run({ seed: seed, maxHours: 3 });
    assert.ok(res.won, 'seed ' + seed + ' did not win');
    times.push(res.time / 60);
  });
  times.forEach(function (m) { assert.ok(m > 40 && m < 100, 'took ' + m.toFixed(1) + ' min'); });
  console.log('   minutes to the Moonlight Derby:', times.map(function (m) { return m.toFixed(0); }).join(', '));
});

test('a festival keeps one snail and makes season two faster', function () {
  var first = sim.run({ seed: 3, maxHours: 3 });
  var s = first.state;
  assert.ok(R.canFestival(s));
  var keep = R.championSnail(s);
  var next = R.festival(s, keep.id);
  assert.ok(next.shells > 0);
  assert.strictEqual(next.stable[0].name, keep.name);
  assert.strictEqual(next.unlocked, 0);
  var second = sim.run({ state: next, maxHours: 3 });
  assert.ok(second.won);
  assert.ok(second.time < first.time, (second.time / 60).toFixed(0) + ' vs ' + (first.time / 60).toFixed(0) + ' min');
  console.log('   season two took', (second.time / 60).toFixed(0), 'min');
});

console.log(passed + ' tests passed');
