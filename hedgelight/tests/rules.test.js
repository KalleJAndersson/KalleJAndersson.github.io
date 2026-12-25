/* Run: node hedgelight/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var HL = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(g, secs, input) { for (var i = 0; i < secs / HL.DT && !g.over; i++) { if (g.offer) HL.choose(g, 0); HL.step(g, input); } }

test('the same seed and the same thumb play the same night', function () {
  var a = sim.play(HL.dailySeed('2026-12-17'), 'kite'), b = sim.play(HL.dailySeed('2026-12-17'), 'kite');
  assert.deepStrictEqual(a, b);
  var c = sim.play(HL.dailySeed('2026-12-18'), 'kite');
  assert.notDeepStrictEqual(a, c);
});

test('the hedgehog moves with the thumb and never faster than full speed', function () {
  var g = HL.newRun(1);
  HL.step(g, { x: 5, y: 0 });
  assert(g.p.x > 1.9 && g.p.x < 2, g.p.x);
  assert.strictEqual(g.p.y, 0);
});

test('the spark finds and kills a nearby moth, which leaves dew', function () {
  var g = HL.newRun(2);
  g.spawnT = 99;
  g.foes.push({ id: 999, type: 'moth', x: 80, y: 0, hp: 5, max: 5, r: 10, spd: 0, hit: 0, kx: 0, ky: 0 });
  run(g, 1);
  assert.strictEqual(g.kills, 1);
  assert(g.drops.length + g.dew > 0);
});

test('touching a moth costs a heart, then a moment of safety', function () {
  var g = HL.newRun(3);
  g.spawnT = 99; g.cd.spark = 99;
  g.foes.push({ id: 999, type: 'moth', x: 5, y: 0, hp: 50, max: 50, r: 10, spd: 0, hit: 0, kx: 0, ky: 0 });
  HL.step(g, null);
  assert.strictEqual(g.p.hp, 4);
  g.foes[0].x = 5; g.foes[0].kx = 0;
  HL.step(g, null);
  assert.strictEqual(g.p.hp, 4);
});

test('enough dew opens a choice of three different upgrades', function () {
  var g = HL.newRun(4);
  g.spawnT = 99;
  g.drops.push({ x: 0, y: 0, kind: 'dew', v: 5, pull: true });
  HL.step(g, null);
  assert.strictEqual(g.level, 2);
  assert.strictEqual(g.offer.length, 3);
  assert.strictEqual(new Set(g.offer).size, 3);
  var t = g.t;
  HL.step(g, null);
  assert.strictEqual(g.t, t, 'the night waits while you choose');
  var k = g.offer[1];
  HL.choose(g, 1);
  assert.strictEqual(g.offer, null);
  assert(g.lv[k] >= 1);
});

test('thick quills add a heart, and maxed upgrades stop being offered', function () {
  var g = HL.newRun(5);
  g.offer = ['quills']; HL.choose(g, 0);
  assert.strictEqual(g.p.maxHp, 6);
  Object.keys(HL.UPGRADES).forEach(function (k) { g.lv[k] = HL.MAX_LEVEL; });
  g.queued = 1; g.xp = 0;
  g.drops.push({ x: 0, y: 0, kind: 'dew', v: 1, pull: true });
  g.xp = g.xpNext - 1; g.spawnT = 99;
  HL.step(g, null);
  assert.deepStrictEqual(g.offer, ['snack']);
});

test('the night ends at dawn with a win', function () {
  var g = HL.newRun(6);
  g.t = HL.NIGHT - HL.DT / 2;
  HL.step(g, null);
  assert(g.over && g.won);
  assert(HL.score(g) > 1500);
});

test('a big moth arrives at two minutes', function () {
  var g = HL.newRun(7);
  g.t = HL.BOSS_AT - 0.01; g.p.hp = 99; g.p.maxHp = 99;
  run(g, 0.1);
  assert(g.foes.some(function (f) { return f.type === 'boss'; }));
});

test('daily streak counts days that reach dawn, in a row', function () {
  var s = HL.newSave();
  assert.strictEqual(HL.finishDaily(s, '2026-12-17', false, 900).streak, 0);
  assert.strictEqual(HL.finishDaily(s, '2026-12-17', true, 5000).streak, 1);
  assert.strictEqual(HL.finishDaily(s, '2026-12-17', true, 6000).newlyDone, false);
  assert.strictEqual(s.daily.scores['2026-12-17'], 6000);
  assert.strictEqual(HL.finishDaily(s, '2026-12-18', true, 5000).streak, 2);
  assert.strictEqual(HL.shownStreak(s, '2026-12-19'), 2);
  assert.strictEqual(HL.shownStreak(s, '2026-12-20'), 2, 'grace day');
  assert.strictEqual(HL.shownStreak(s, '2026-12-21'), 0);
  assert.strictEqual(HL.finishDaily(s, '2026-12-21', true, 5000).streak, 1);
  assert.strictEqual(s.daily.bestStreak, 2);
});

test('share text has the night number, result and build', function () {
  var g = HL.newRun(8); g.won = true; g.over = true; g.kills = 321; g.lv.glow = 3;
  var txt = HL.shareText('2026-12-18', g, 4);
  assert(/Hedgelight 18 Dec/.test(txt));
  assert(/dawn/.test(txt) && /321 moths/.test(txt) && /🔥4/.test(txt) && /🔆3/.test(txt));
});

test('balance: a careful bot usually reaches dawn, standing still never does', function () {
  var wins = 0, idle = 0;
  for (var i = 0; i < 10; i++) {
    var seed = HL.dailySeed('2027-02-' + (i + 1));
    wins += sim.play(seed, 'kite').won;
    idle += sim.play(seed, 'idle').won;
  }
  assert(wins >= 4, 'kite wins ' + wins);
  assert.strictEqual(idle, 0);
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(HL.graceOk('2026-12-31', '', '2027-01-02'), 'one missed day');
  assert.ok(!HL.graceOk('2026-12-31', '', '2027-01-03'), 'two missed days');
  assert.ok(!HL.graceOk('2026-12-31', '2026-12-28', '2027-01-02'), 'grace used this week');
  assert.ok(HL.graceOk('2026-12-31', '2026-12-26', '2027-01-02'), 'a week later it is back');
});

test('an endless run goes on after dawn, pays the dawn bonus and gets a calm start', function () {
  var g = HL.newRun(9, true);
  g.t = HL.NIGHT - HL.DT / 2; g.p.hp = 3; g.bossDone = true;
  g.foes.push({ id: 999, type: 'moth', x: 300, y: 0, hp: 50, max: 50, r: 10, spd: 0, hit: 0, kx: 0, ky: 0 });
  HL.step(g, null);
  assert(!g.over && !g.won);
  assert.strictEqual(g.nights, 1);
  assert.strictEqual(g.p.hp, 4);
  assert.strictEqual(g.bonus, 1500 + 3 * 200);
  run(g, HL.MORNING - 1);
  assert.strictEqual(g.foes.length, 0);
  g.p.hp = g.p.maxHp = 9999;
  run(g, 116);
  assert(g.foes.some(function (f) { return f.type === 'boss'; }), 'a boss every night');
});

test('a won night can go on without losing or doubling points', function () {
  var g = HL.newRun(10);
  g.t = HL.NIGHT - HL.DT / 2;
  HL.step(g, null);
  var sc = HL.score(g);
  assert(g.won);
  HL.goOn(g);
  assert(!g.over && g.endless);
  assert.strictEqual(HL.score(g), sc);
  HL.step(g, null);
  assert(g.t > HL.NIGHT);
});

test('endless upgrades never run out, the daily night keeps its old choices', function () {
  var g = HL.newRun(11, true);
  Object.keys(HL.UPGRADES).forEach(function (k) { g.lv[k] = HL.MAX_LEVEL; });
  g.xp = g.xpNext; g.spawnT = 99;
  HL.step(g, null);
  assert.deepStrictEqual(g.offer, ['flame', 'snack', 'heart']);
  HL.choose(g, 2);
  assert.strictEqual(g.p.maxHp, 6);
});

test('an endless run saved halfway plays on exactly the same', function () {
  var a = HL.newRun(12, true); a.p.hp = a.p.maxHp = 999;
  run(a, 200, { x: 0.6, y: 0.2 });
  a.fx.length = 0;
  var b = JSON.parse(JSON.stringify(a));
  run(a, 20, { x: 0, y: 1 }); run(b, 20, { x: 0, y: 1 });
  assert.strictEqual(HL.score(a), HL.score(b));
  assert.deepStrictEqual(a.p, b.p);
});

console.log(passed + ' passed');
