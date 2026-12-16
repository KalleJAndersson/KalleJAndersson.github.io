/* Run: node windtrade/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function near(a, b, eps, msg) { assert.ok(Math.abs(a - b) <= (eps || 1e-9) * Math.max(1, Math.abs(b)), (msg || '') + ' ' + a + ' vs ' + b); }

test('wager payouts: rise, fall, leverage and no debt', function () {
  near(R.payout(100, 'rise', 1, 1.1), 110);
  near(R.payout(100, 'rise', 5, 1.1), 150);
  near(R.payout(100, 'fall', 1, 1.1), 90);
  near(R.payout(100, 'fall', 3, 0.9), 130);
  assert.strictEqual(R.payout(100, 'rise', 10, 0.85), 0, 'a lost wager costs the stake, never more');
  near(R.payout(100, 'fall', 5, 0.05), 575, 1e-9, 'selling the wind pays in a crash');
});

test('the same seed plays the same market', function () {
  var a = R.newState(42), b = R.newState(42);
  R.advance(a, 300); R.advance(b, 300);
  assert.deepStrictEqual(a.prices, b.prices);
  assert.strictEqual(a.bells, Math.floor(300 / R.BELL_SECONDS));
});

test('a bell settles a standing order at the new price, minus wine money', function () {
  var s = R.newState(1);
  s.purse = 1000;
  R.setOrder(s, 0, { variety: 'admiral', dir: 'rise', lev: 1, stake: 0.5 });
  assert.strictEqual(R.placeOrders(s), 1);
  near(s.purse, 500);
  var p0 = s.prices.admiral;
  R.advance(s, R.BELL_SECONDS);
  var ratio = s.prices.admiral / p0;
  near(s.purse, 500 + 500 * (1 - R.WINE_MONEY) * ratio + R.gardenRate(s) * 0, 1e-6);
  assert.strictEqual(s.lastResults.length, 1);
  assert.strictEqual(s.open.length, 0, 'no broker yet, so nothing is placed again');
});

test('the broker places orders every bell; leverage needs the upgrade', function () {
  var s = R.newState(2);
  s.purse = 1e6;
  R.setOrder(s, 0, { variety: 'gouda', lev: 5, stake: 0.1 });
  assert.strictEqual(s.orders[0].lev, 1, '5× is not unlocked yet');
  ['broker', 'notes2', 'notes3', 'notes5'].forEach(function (id) { assert.ok(R.buyUpgrade(s, id)); });
  R.setOrder(s, 0, { lev: 5 });
  assert.strictEqual(s.orders[0].lev, 5);
  R.advance(s, R.BELL_SECONDS);
  assert.strictEqual(s.open.length, 1);
  assert.strictEqual(s.open[0].lev, 5);
});

test('stakes over 100% across seats are scaled down', function () {
  var s = R.newState(3);
  s.purse = 1000; s.upgrades.seat2 = true;
  R.setOrder(s, 0, { stake: 1 }); R.setOrder(s, 1, { stake: 1 });
  assert.strictEqual(R.placeOrders(s), 2);
  near(s.purse, 0, 1e-9);
  near(R.openStake(s), 1000 * (1 - R.WINE_MONEY));
});

test('fever rises each bell and crash risk only starts past the threshold', function () {
  var s = R.newState(4);
  assert.strictEqual(R.crashChance(s), 0);
  s.mania = 0.5; assert.strictEqual(R.crashChance(s), 0);
  s.mania = 1; near(R.crashChance(s), 0.4);
  s.perks.cool = true; s.mania = 0.6; assert.strictEqual(R.crashChance(s), 0, 'cool head delays the risk');
  assert.strictEqual(R.feverWord(0.7), 'Mania');
});

test('a crash: buyers default, the bank is safe, shorts pay, half the heirlooms rot', function () {
  var s = R.newState(5);
  s.upgrades.bank = true; s.upgrades.seat2 = true;
  s.purse = 2e6;
  R.deposit(s, 0.5);
  near(s.bank, 1e6 * (1 - R.BANK_FEE));
  R.setOrder(s, 0, { variety: 'semper', dir: 'rise', stake: 0.5 });
  R.setOrder(s, 1, { variety: 'semper', dir: 'fall', stake: 0.5 });
  R.placeOrders(s);
  s.mania = 1; s.nextCrash = 0;           // force the crash at this bell
  var ev = R.ringBell(s);
  assert.ok(ev.crashed);
  assert.strictEqual(s.over, 'crash');
  var rise = ev.results[0], fall = ev.results[1];
  assert.ok(rise.back < rise.stake * 0.1, 'rise wager lost');
  assert.ok(fall.back > fall.stake * 1.9, 'fall wager paid');
  near(s.bank, 1e6 * (1 - R.BANK_FEE), 1e-9, 'bank untouched');
  assert.strictEqual(s.overHeirlooms, Math.floor(R.heirloomsFor(R.worth(s)) / 2));
  assert.strictEqual(s.crashes, 1);
  assert.strictEqual(R.tap(s), 0, 'market is shut until next season');
});

test('retiring returns open stakes and pays full heirlooms', function () {
  var s = R.newState(6);
  s.purse = 1e7;
  R.setOrder(s, 0, { stake: 0.5 });
  R.placeOrders(s);
  var w = R.worth(s);
  assert.ok(R.retire(s));
  near(s.purse, w);
  assert.strictEqual(s.overHeirlooms, R.heirloomsFor(w));
  assert.strictEqual(s.heirlooms, R.heirloomsFor(w));
  R.nextSeason(s);
  assert.strictEqual(s.season, 2);
  assert.strictEqual(s.purse, 20);
  assert.ok(R.heirloomMult(s) > 1, 'heirlooms boost the garden');
});

test('heirloom formula grows with the number of digits', function () {
  assert.strictEqual(R.heirloomsFor(999), 0);
  assert.strictEqual(R.heirloomsFor(1e5), 2);
  assert.strictEqual(R.heirloomsFor(1e9), 18);
  assert.strictEqual(R.heirloomsFor(1e13), 50);
});

test('garden: costs grow, crowds double, produce follows the Gouda price', function () {
  var s = R.newState(7);
  s.purse = 1e9;
  near(R.partCost(s, 'window', 2), 12 + 12 * 1.15);
  R.buyPart(s, 'window', 10);
  near(R.gardenRate(s), 10 * 0.5 * 2);
  s.prices.gouda *= 3;
  near(R.gardenRate(s), 10 * 0.5 * 2 * 3);
  var n = R.maxAffordable(s, 'kitchen');
  assert.strictEqual(R.buyPart(s, 'kitchen', 'max'), n);
});

test('perks: friends grants the broker now and every season; the Black Tulip wins', function () {
  var s = R.newState(8);
  s.heirlooms = 1000;
  assert.ok(R.buyPerk(s, 'friends'));
  assert.ok(s.upgrades.broker && s.upgrades.bank);
  R.retire(s); R.nextSeason(s);
  assert.ok(s.upgrades.broker);
  assert.ok(!R.buyPerk(s, 'friends'), 'only once');
  assert.ok(R.buyPerk(s, 'quill'));
  assert.ok(R.leverageChoices(s).indexOf(25) >= 0);
  assert.ok(R.buyPerk(s, 'black'));
  assert.ok(s.won);
});

test('the weathervane tells the truth about the next bell', function () {
  var s = R.newState(9);
  s.perks.vane = true;
  R.ringBell(s);                         // the next hint is rolled with the vane
  for (var i = 0; i < 40; i++) {
    s.nextCrash = 1;                     // no crash in this test
    var p = {}; R.VARIETIES.forEach(function (v) { p[v.id] = s.prices[v.id]; });
    var h = s.hint;
    R.ringBell(s);
    var up = s.prices[h.variety] >= p[h.variety];
    assert.strictEqual(up, h.dir === 'rise');
  }
});

test('offline: garden grows, the tavern stays shut, capped at eight hours', function () {
  var s = R.newState(10);
  s.purse = 1e6; R.buyPart(s, 'kitchen', 20);
  var p = s.purse, rate = R.gardenRate(s), bells = s.bells, m = s.mania;
  R.offline(s, 24 * 3600);
  near(s.purse - p, rate * R.OFFLINE_CAP_SECONDS, 1e-9);
  assert.strictEqual(s.bells, bells);
  assert.strictEqual(s.mania, m);
});

test('save and load round-trip', function () {
  var s = R.newState(11);
  s.purse = 5e5; R.buyPart(s, 'walled', 3); R.buyUpgrade(s, 'broker');
  R.setOrder(s, 0, { variety: 'viceroy', stake: 0.3 });
  R.advance(s, 100);
  var t = R.deserialize(R.serialize(s));
  assert.deepStrictEqual(JSON.parse(R.serialize(t)), JSON.parse(R.serialize(s)));
  assert.strictEqual(R.deserialize('nonsense'), null);
  assert.strictEqual(R.deserialize('{"v":99}'), null);
});

test('balance: a careful bot grows the Black Tulip in 1 to 2.5 hours', function () {
  [7, 8, 9].forEach(function (seed) {
    var out = sim.run({ tps: 2, maxHours: 5, retireAt: 0.06, seed: seed, quiet: true });
    var h = out.state.time / 3600;
    assert.ok(out.state.won, 'seed ' + seed + ' should finish');
    assert.ok(h > 1 && h < 2.5, 'seed ' + seed + ' took ' + h.toFixed(2) + ' h');
    assert.ok(out.seasons[0].length > 300 && out.seasons[0].length < 720, 'first season lasts 5 to 12 minutes');
  });
});

test('balance: riding every crash is clearly slower than retiring in time', function () {
  var careful = sim.run({ tps: 2, maxHours: 6, retireAt: 0.06, seed: 7, quiet: true }).state.time;
  var greedy = sim.run({ tps: 2, maxHours: 6, retireAt: 1, seed: 7, quiet: true }).state.time;
  assert.ok(greedy > careful * 1.5, 'greedy ' + greedy + ' careful ' + careful);
});

test('balance: numbers explode, a late season passes a trillion guilders', function () {
  var out = sim.run({ tps: 2, maxHours: 5, retireAt: 0.06, seed: 7, quiet: true });
  var peak = Math.max.apply(null, out.seasons.map(function (r) { return r.peak; }));
  assert.ok(peak > 1e12, 'peak ' + peak);
});

console.log(passed + ' tests passed');
