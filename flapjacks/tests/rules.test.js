/* Run: node flapjacks/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var FJ = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function fresh(seed) { var s = FJ.newRun(seed || 1); FJ.startRound(s); return s; }
/** Drop a pancake so it lands at exactly x (no wind, pan placed by hand). */
function placeAt(s, x) {
  var rd = s.round;
  rd.calmUntil = Infinity;
  rd.panPhase = Math.asin(Math.max(-1, Math.min(1, x / FJ.PAN_AMP)));
  rd.panW = 0;
  rd.reload = 0;
  assert(FJ.drop(s), 'drop allowed');
  while (rd.falling) FJ.step(s, 1 / 60);
}

test('same seed gives the same wind and weather', function () {
  var a = fresh(7), b = fresh(7);
  assert.deepStrictEqual(a.round.gusts.slice(0, 50), b.round.gusts.slice(0, 50));
  assert.strictEqual(a.nextWeather, b.nextWeather);
});

test('day 1 is sunny, day 2 breezy, every 4th day is a squall', function () {
  assert.strictEqual(fresh().round.weather, 'sunny');
  var r = FJ.rng(3);
  assert.strictEqual(FJ.weatherFor(2, r), 'breezy');
  assert.strictEqual(FJ.weatherFor(4, r), 'storm');
  assert.strictEqual(FJ.weatherFor(8, r), 'storm');
});

test('the landing prediction is exact, wind and all', function () {
  for (var seed = 1; seed < 30; seed++) {
    var s = fresh(seed);
    s.round.gusts = FJ.makeGusts('storm', FJ.rng(seed), 1, 60);
    FJ.step(s, seed * 0.173);
    var want = FJ.predict(s);
    s.round.reload = 0;
    FJ.drop(s);
    var f = s.round.falling, x;
    while (s.round.falling) { x = s.round.falling.x; FJ.step(s, 1 / 60); }
    var last = s.round.stack.length ? s.round.stack[s.round.stack.length - 1].x : null;
    if (last !== null && !s.round.stack[s.round.stack.length - 1].perfect) assert(Math.abs(last - want) < 1e-9, 'seed ' + seed);
    else if (last === null) assert(Math.abs(want) > s.round.plateW / 2 - 1e-9, 'missed only if prediction was off the plate');
  }
});

test('a fall takes about a second and wind pushes the pancake sideways', function () {
  var s = fresh();
  s.round.gusts = [{ t: 0, a: 30 }];
  s.round.panPhase = 0; s.round.panW = 0;
  assert(Math.abs(FJ.predict(s) - 15) < 1, 'drift ' + FJ.predict(s));
});

test('a centred landing is perfect, snaps straight and is glued', function () {
  var s = fresh();
  placeAt(s, 0);
  placeAt(s, 1);
  var top = s.round.stack[1];
  assert(top.perfect && top.glued && top.x === 0);
  assert.strictEqual(s.round.perfects, 2);
});

test('a pancake whose middle misses the one below slides off', function () {
  var s = fresh();
  placeAt(s, 0);
  placeAt(s, 16);
  assert.strictEqual(s.round.stack.length, 1);
  assert.strictEqual(s.round.lost, 1);
});

test('a leaning tower topples when its weight is past the edge', function () {
  var s = fresh();
  placeAt(s, 0);
  placeAt(s, 10);
  placeAt(s, 20);
  assert.strictEqual(FJ.findTopple(s.round), -1, 'still standing');
  assert(FJ.wobble(s.round) > 0.6, 'but wobbly');
  placeAt(s, 30); // centre of the top three is 20, past the bottom pancake's edge at 15
  assert(s.round.toppled > 0, 'toppled');
  assert(s.round.stack.length < 4);
});

test('glue (Syrup Drizzle) keeps a lean from toppling at that joint', function () {
  var s = fresh();
  s.powers = ['syrup'];
  placeAt(s, 0);
  placeAt(s, 10);
  FJ.usePower(s, 0);
  placeAt(s, 20);
  assert(s.round.stack[2].glued);
  assert.strictEqual(s.round.toppled, 0);
});

test('stacking the order serves breakfast and pays coins', function () {
  var s = fresh();
  var n = s.round.target;
  for (var i = 0; i < n; i++) placeAt(s, i % 2 ? 4 : -4);
  assert.strictEqual(s.round.ended, 'served');
  assert.strictEqual(s.phase, 'shop');
  assert(s.coins >= 3 + 3, 'order + spare batter');
  assert.strictEqual(s.hearts, 3);
});

test('running out of batter costs a heart, three short stacks end the run', function () {
  var s = fresh();
  for (var k = 0; k < 3; k++) {
    while (!s.round.ended) placeAt(s, 25);
    assert.strictEqual(s.round.ended, 'short');
    if (k < 2) { assert.strictEqual(s.phase, 'shop'); FJ.startRound(s); }
  }
  assert.strictEqual(s.hearts, 0);
  assert.strictEqual(s.phase, 'over');
});

test('three perfects in a row give a bonus batter', function () {
  var s = fresh();
  var b = s.round.batter;
  placeAt(s, 0); placeAt(s, 0); placeAt(s, 0);
  assert.strictEqual(s.round.batter, b - 3 + 1);
});

test('shop: buy, slot limits, reroll and perks change the next breakfast', function () {
  var s = fresh();
  s.phase = 'shop'; s.coins = 100;
  s.offers = [{ kind: 'perk', id: 'bigladle', cost: 6 }, { kind: 'perk', id: 'butter', cost: 4 }, { kind: 'power', id: 'calm', cost: 3 }];
  assert(FJ.buy(s, 0) && FJ.buy(s, 1) && FJ.buy(s, 2));
  assert(!FJ.buy(s, 0), 'sold');
  assert.strictEqual(s.coins, 100 - 13);
  assert(FJ.reroll(s) && s.rerollCost === 3);
  var rd = FJ.startRound(s);
  assert(Math.abs(rd.width - FJ.PANCAKE_W * 1.15) < 1e-9);
  assert.strictEqual(rd.batter, rd.target + 3 + 2);
  FJ.usePower(s, 0);
  assert.strictEqual(FJ.windAt(rd, rd.t + 1), 0, 'still air');
});

test('Spatula Nudge straightens the top pancake', function () {
  var s = fresh();
  s.powers = ['spatula'];
  placeAt(s, 0); placeAt(s, 9);
  FJ.usePower(s, 0);
  assert.strictEqual(s.round.stack[1].x, 0);
});

test('balance: wind-ignoring tapping fails early, careful play usually beats the week', function () {
  var masher = 0, human = 0, shadow = 0, N = 12;
  for (var i = 1; i <= N; i++) {
    if (sim.play('masher', i * 101).won) masher++;
    if (sim.play('human', i * 101).won) human++;
    if (sim.play('shadow', i * 101).won) shadow++;
  }
  assert.strictEqual(shadow, N, 'perfect aim always wins');
  assert(human >= N / 2, 'human-like bot wins ' + human + '/' + N);
  assert(masher <= N / 3, 'masher wins ' + masher + '/' + N);
});

test('taller towers pay more and served towers earn style points', function () {
  assert.strictEqual(FJ.heightBonus(3), 0);
  assert.strictEqual(FJ.heightBonus(10), 30);
  var clean = { stack: new Array(8), lost: 0, toppled: 0, perfects: 8, maxLean: 0.8, bestStreak: 8 };
  var names = FJ.towerBonuses({}, clean).map(function (b) { return b[0]; });
  assert.deepStrictEqual(names, ['Clean tower', 'All-syrup tower', 'Daredevil lean', 'Streak of 8']);
  var messy = { stack: new Array(8), lost: 2, toppled: 0, perfects: 1, maxLean: 0.2, bestStreak: 1 };
  assert.strictEqual(FJ.towerBonuses({}, messy).length, 0);
});

console.log('\n' + passed + ' tests passed');
