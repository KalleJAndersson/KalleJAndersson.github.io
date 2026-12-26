/* Run: node drawbridge/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var DR = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(st, secs) { for (var i = 0; i < secs / DR.DT && !st.over; i++) DR.step(st, DR.DT); }
function solo(type) { var st = DR.newShift({ name: 't', bridges: [type], time: 999, trains: [999, 999], ships: [999, 999], barge: 0, low: 0 }, 1); st.spawns = []; return st; }
function train(st, s, dir) { st.trains.push({ id: 90, b: 0, dir: dir || 1, s: s, v: DR.TRAIN.speed, waited: false, waitT: 0, grumped: false }); }
function ship(st, s, kind) { st.ships.push({ id: 91, kind: kind || 'sail', s: s, v: DR.SHIPS[kind || 'sail'].speed, passed: 0, waited: false, waitT: 0, grumped: false }); }

test('the same seed makes the same shift, another seed a different one', function () {
  var a = sim.play(DR.LEVELS[4], 42, 'keen'), b = sim.play(DR.LEVELS[4], 42, 'keen'), c = sim.play(DR.LEVELS[4], 43, 'keen');
  assert.deepStrictEqual(a, b);
  assert.notDeepStrictEqual(a, c);
});

test('a tap opens the bridge, another closes it, and it settles then locks', function () {
  var st = solo('lift');
  DR.tap(st, 0); assert.strictEqual(st.bridges[0].mode, 'opening');
  run(st, 1.5); assert.strictEqual(st.bridges[0].mode, 'open');
  DR.tap(st, 0); run(st, 1.45); assert.strictEqual(st.bridges[0].mode, 'settling');
  run(st, 1.1); assert.strictEqual(st.bridges[0].mode, 'locked');
  assert.strictEqual(st.perfect, 0);
});

test('a tap in the green part of the ring is a Perfect lock worth 50', function () {
  var st = solo('lift');
  DR.tap(st, 0); run(st, 1.5); DR.tap(st, 0); run(st, 1.45);
  run(st, 0.25); DR.tap(st, 0);
  assert.strictEqual(st.bridges[0].mode, 'locked');
  assert.strictEqual(st.perfect, 1);
  assert.strictEqual(st.score, 50);
});

test('fold bridges never lock by themselves', function () {
  var st = solo('fold');
  DR.tap(st, 0); run(st, 1); DR.tap(st, 0); run(st, 10);
  assert.strictEqual(st.bridges[0].mode, 'settling');
});

test('a train stops at the red signal and never drives onto an open bridge', function () {
  var st = solo('lift');
  DR.tap(st, 0); run(st, 1.5);
  train(st, -40);
  run(st, 6);
  assert(st.trains[0].s <= DR.STOP + 0.01, st.trains[0].s);
  assert(st.trains[0].waited);
  assert.strictEqual(st.crossed.train, 0);
});

test('a train already braking past the point of no return keeps the bridge shut', function () {
  var st = solo('lift');
  train(st, DR.STOP - 10);
  DR.tap(st, 0);
  assert.strictEqual(st.bridges[0].mode, 'locked');
  assert.strictEqual(st.bridges[0].pending, true);
  run(st, 3);
  assert.strictEqual(st.crossed.train, 1);
  assert.notStrictEqual(st.bridges[0].mode, 'locked'); // the waiting tap opened it afterwards
});

test('a smooth train scores full points, a waiting one fewer', function () {
  var st = solo('lift');
  train(st, -100); run(st, 6);
  assert.strictEqual(st.score, DR.TRAIN.smooth);
  var st2 = solo('lift');
  DR.tap(st2, 0); train(st2, -100); run(st2, 3); DR.tap(st2, 0); run(st2, 8);
  assert.strictEqual(st2.crossed.train, 1);
  assert.strictEqual(st2.score, DR.TRAIN.waited);
});

test('a ship waits for a closed bridge, then passes when it is fully open', function () {
  var st = solo('swing');
  ship(st, 200);
  run(st, 6);
  var s = st.ships[0];
  assert(s.s <= DR.shipStop(st.bridges[0]) + 0.01);
  DR.tap(st, 0); run(st, 8);
  assert.strictEqual(st.crossed.ship, 1);
});

test('the bridge will not close on a ship underneath it', function () {
  var st = solo('lift');
  DR.tap(st, 0); run(st, 1.5);
  ship(st, DR.shipStop(st.bridges[0]) + 10);
  DR.tap(st, 0);
  assert.strictEqual(st.bridges[0].mode, 'open');
  assert(st.bridges[0].pending);
});

test('canoes and ducks slip under a closed bridge and score nothing', function () {
  var st = solo('lift');
  ship(st, 100, 'canoe'); ship(st, 60, 'ducks');
  run(st, 30);
  assert.strictEqual(st.ships.length, 0);
  assert.strictEqual(st.score, 0);
});

test('waiting too long costs a heart; three and the shift is over', function () {
  var st = solo('lift');
  for (var k = 0; k < 3; k++) { st.bridges.push({ type: 'lift', y: 100 + k * 150, pos: 0, mode: 'locked', lockT: 0, pending: false }); }
  st.bridges.shift();
  ship(st, 50); run(st, 16);
  assert.strictEqual(st.hearts, 2);
  st.ships[0].waitT = 0; st.ships[0].grumped = false; run(st, 12);
  assert.strictEqual(st.hearts, 1);
});

test('stars: no stars when the shift is lost, three when near par', function () {
  var st = solo('lift');
  st.over = true; st.won = false; assert.strictEqual(DR.stars(st), 0);
  st.won = true; st.par = 1000; st.score = 960; assert.strictEqual(DR.stars(st), 3);
  st.score = 700; assert.strictEqual(DR.stars(st), 2);
  st.score = 100; assert.strictEqual(DR.stars(st), 1);
});

test('every shift can be won by the helper hand, and the first three by a slow player', function () {
  DR.LEVELS.forEach(function (cfg, i) {
    var wins = 0;
    for (var s = 1; s <= 6; s++) if (sim.play(cfg, s * 31 + i, 'keen').won) wins++;
    assert(wins >= 4, 'level ' + (i + 1) + ' keen wins ' + wins);
  });
  for (var i = 0; i < 3; i++) assert(sim.play(DR.LEVELS[i], 5, 'slow').won, 'slow loses level ' + (i + 1));
  assert(!sim.play(DR.LEVELS[0], 5, 'idle').won, 'doing nothing should not win');
});

test('daily shifts differ by day and are fair', function () {
  var days = {};
  for (var k = 10; k < 20; k++) { var L = DR.dailyLevel(DR.hash('2026-12-' + k)); assert(L.bridges.length >= 2 && L.daily); days[L.bridges.join()] = 1; }
  assert(Object.keys(days).length >= 4, 'days look too alike');
  var wins = 0;
  for (var d = 0; d < 10; d++) if (sim.play(DR.dailyLevel(d * 99991 + 7), d, 'keen').won) wins++;
  assert(wins >= 8, 'daily keen wins ' + wins);
});

test('badges come from what happened in the shift', function () {
  var save = { stars: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3 }, badges: {}, perfectLocks: 30 };
  var st = solo('lift'); st.won = true; st.hearts = 3; st.perfect = 2; st.bestCombo = 16;
  var got = DR.newBadges(save, st, 7);
  ['first', 'perfect', 'lock25', 'calm', 'combo15', 'stars', 'streak3', 'streak7'].forEach(function (id) { assert(got.indexOf(id) >= 0, id); });
  assert(got.indexOf('three') < 0 && got.indexOf('all') < 0 && got.indexOf('daily') < 0);
  save.badges.first = 'x';
  assert(DR.newBadges(save, st, 0).indexOf('first') < 0);
});

test('the share text has stars, score and a crossing row, and no spoilers', function () {
  var st = solo('lift'); st.won = true; st.par = 100; st.score = 120; st.log = ['T+', 'S+', 'T-'];
  st.crossed = { train: 2, ship: 1, smooth: 2 };
  var t = DR.shareText(st, 'Daily 18 Dec', ' · 🔥3');
  assert(/⭐⭐⭐/.test(t) && /120 pts/.test(t) && /🚂⛵🚂·/.test(t) && /🔥3/.test(t) && /Smooth 2\/3/.test(t));
});

test('three stars can be won on every shift', function () {
  DR.LEVELS.forEach(function (cfg, i) {
    var top = 0; for (var s = 1; s <= 150 && top < 3; s++) top = Math.max(top, sim.play(cfg, s * 131 + i, 'keen').stars); // a clumsy player: a person does it more often
    assert.strictEqual(top, 3, 'shift ' + (i + 1));
  });
});

test('ten towns with three shifts each, and every new thing is told once', function () {
  assert.strictEqual(DR.LEVELS.length, 30);
  for (var i = 0; i < 30; i++) assert.strictEqual(DR.LEVELS[i].name, DR.LEVELS[i - i % 3].name);
  for (i = 12; i < 30; i += 3) assert(DR.LEVELS[i].news, DR.LEVELS[i].name);
});

test('a gust makes the bridge half as fast, a sinking bridge comes up slowly', function () {
  var st = solo('lift'); st.gusts = [0]; DR.tap(st, 0); run(st, 1.5); assert.strictEqual(st.bridges[0].mode, 'opening'); run(st, 1.5); assert.strictEqual(st.bridges[0].mode, 'open');
  assert(DR.windy(st)); run(st, 4); assert(!DR.windy(st));
  st = solo('sink'); DR.tap(st, 0); run(st, 0.85); assert.strictEqual(st.bridges[0].mode, 'open'); DR.tap(st, 0); run(st, 2.3); assert.strictEqual(st.bridges[0].mode, 'closing'); run(st, 0.3); assert.strictEqual(st.bridges[0].mode, 'settling');
});

test('the bridge stays shut until the last car of a freight train is over', function () {
  var st = solo('lift'); train(st, DR.STOP + 20); st.trains[0].freight = true;
  run(st, 1.5); DR.tap(st, 0); assert(st.bridges[0].pending, 'cars still on it');
  run(st, 3); assert.strictEqual(st.crossed.train, 1); assert.strictEqual(st.score, DR.FREIGHT.smooth);
});

test('a race fleet arrives close together', function () {
  var st = DR.newShift(DR.LEVELS[21], 3), at = st.spawns.filter(function (s) { return s.kind === 'race'; }).map(function (s) { return s.at; });
  assert(at.length >= 4 && at.length % 4 === 0); assert(at[3] - at[0] < 4);
});

test('waiting is counted, and the least of it is kept with the stars it was won with', function () {
  var st = solo('lift'); train(st, -100); run(st, 6); assert(st.lost < 0.2, st.lost);
  st = solo('lift'); DR.tap(st, 0); train(st, -100); run(st, 8); assert(st.lost > 4, st.lost);
  var a = DR.leastWait(undefined, 0, 2, 31.26); assert.deepStrictEqual(a, { s: 2, t: 31.3 });
  assert.strictEqual(DR.leastWait(a, 2, 2, 40), a); assert.strictEqual(DR.leastWait(a, 2, 1, 5), a);
  assert.deepStrictEqual(DR.leastWait(a, 2, 3, 90), { s: 3, t: 90 }); assert.strictEqual(DR.leastWait(undefined, 3, 2, 9), undefined);
});

console.log('\n' + passed + ' tests passed');
