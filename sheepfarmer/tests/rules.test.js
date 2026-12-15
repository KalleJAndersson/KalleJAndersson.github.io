/* Run: node sheepfarmer/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function close(a, b, msg) { assert(Math.abs(a - b) < 1e-6, (msg || '') + ' ' + a + ' != ' + b); }

test('you start poor with one woolly sheep', function () {
  var s = R.newState();
  assert.strictEqual(s.money, 0);
  assert.strictEqual(s.sheep, 1);
  close(s.fleece, R.FLEECE_CAP);
  assert.strictEqual(R.title(s), 'Poor shepherd');
});

test('shearing moves fleece to wool and selling pays', function () {
  var s = R.newState();
  assert.strictEqual(R.shear(s), 1);
  close(s.goods.wool, 1);
  close(s.fleece, R.FLEECE_CAP - 1);
  var got = R.sell(s, 'wool');
  close(got, R.price(s, 'wool'));
  close(s.money, got);
  close(s.earned, got);
  assert.strictEqual(s.goods.wool, 0);
});

test('shearing a bare sheep gives nothing', function () {
  var s = R.newState();
  s.fleece = 0;
  assert.strictEqual(R.shear(s), 0);
});

test('wool grows back up to the cap', function () {
  var s = R.newState();
  s.fleece = 0;
  R.tick(s, 1);
  close(s.fleece, R.growthRate(s));
  R.tick(s, 1000);
  close(s.fleece, R.fleeceCap(s));
});

test('crafting needs the tool and enough input', function () {
  var s = R.newState();
  s.goods.wool = 10;
  assert.strictEqual(R.craft(s, 'yarn'), 0, 'no wheel yet');
  s.upgrades.wheel = true;
  assert.strictEqual(R.craft(s, 'yarn'), 1);
  close(s.goods.wool, 8);
  s.goods.wool = 1;
  assert.strictEqual(R.craft(s, 'yarn'), 0, 'not enough wool');
});

test('the pasture limits how many sheep you can buy', function () {
  var s = R.newState();
  s.money = 1e9;
  var bought = R.buySheep(s, 100);
  assert.strictEqual(bought, R.pastureCap(s) - 1, 'only as many as fit');
  assert.strictEqual(s.sheep, R.pastureCap(s));
  assert.strictEqual(R.buySheep(s, 'max'), 0, 'full');
  assert(R.buyLand(s, 'meadow'));
  assert.strictEqual(R.pastureCap(s), 10);
  assert(R.landCost(s, 'meadow') > R.LAND[0].cost);
});

test('sheep get pricier as the flock grows', function () {
  assert(R.sheepCost(100) > R.sheepCost(10));
  var s = R.newState();
  close(R.sheepCostFor(s, 2), R.sheepCost(1) + R.sheepCost(2));
});

test('you cannot buy what you cannot afford', function () {
  var s = R.newState();
  assert(!R.hire(s, 'farmhand'));
  assert(!R.buyUpgrade(s, 'stall'));
  assert.strictEqual(R.buySheep(s, 1), 0);
  assert.strictEqual(s.money, 0);
});

test('workers need their tool and cost more each hire', function () {
  var s = R.newState();
  s.money = 1e6;
  assert(!R.hire(s, 'spinner'), 'needs spinning wheel');
  assert(R.buyUpgrade(s, 'wheel'));
  var c0 = R.workerCost(s, 'spinner');
  assert(R.hire(s, 'spinner'));
  assert(R.workerCost(s, 'spinner') > c0);
  assert(!R.buyUpgrade(s, 'wheel'), 'only once');
});

test('idle workers run the whole chain from sheep to clothes', function () {
  var s = R.newState();
  s.sheep = 50;
  s.fleece = 0;
  ['wheel', 'loom', 'sewing'].forEach(function (u) { s.upgrades[u] = true; });
  s.workers.farmhand = 30; s.workers.spinner = 20; s.workers.weaver = 10; s.workers.tailor = 10;
  for (var i = 0; i < 120; i++) R.tick(s, 1);
  assert(s.goods.clothes > 0, 'made clothes: ' + s.goods.clothes);
  assert(R.incomeRate(s) > 0);
});

test('auto-sell sells what is left after processing', function () {
  var s = R.newState();
  s.sheep = 20; s.fleece = 0;
  s.upgrades.stall = true; s.upgrades.wheel = true;
  s.workers.farmhand = 10; s.workers.spinner = 1;
  R.setAutosell(s, 'wool', true);
  R.setAutosell(s, 'yarn', true);
  for (var i = 0; i < 10; i++) R.tick(s, 1);
  assert.strictEqual(s.goods.wool, 0);
  assert.strictEqual(s.goods.yarn, 0);
  assert(s.money > 0);
  var noStall = R.newState();
  assert(!R.setAutosell(noStall, 'wool', true), 'needs a market stall');
});

test('lambing pens grow the flock up to the pasture', function () {
  var s = R.newState();
  s.upgrades.breeding = true;
  s.sheep = 4;
  for (var i = 0; i < 1000; i++) R.tick(s, 1);
  assert.strictEqual(s.sheep, R.pastureCap(s));
});

test('brokers buy wool with your money', function () {
  var s = R.newState();
  s.upgrades.license = true;
  s.workers.broker = 1;
  s.money = 1e6;
  s.fleece = 0; s.sheep = 0;
  R.tick(s, 1);
  close(s.goods.wool, 100);
  close(s.money, 1e6 - 100 * R.importPrice(s));
  assert(R.importPrice(s) > R.price(s, 'wool'), 'no free money from importing');
  var broke = R.newState(); broke.upgrades.license = true; broke.workers.broker = 1; broke.fleece = 0;
  R.tick(broke, 1);
  assert(broke.money >= 0);
});

test('upgrades multiply prices and rates', function () {
  var s = R.newState();
  var p = R.price(s, 'clothes');
  s.upgrades.label = true;
  close(R.price(s, 'clothes'), p * 2);
  s.workers.farmhand = 1;
  var r = R.stageRate(s, 'wool');
  s.upgrades.dog = true;
  close(R.stageRate(s, 'wool'), r * 2);
});

test('fashion trends double one price for a while', function () {
  var s = R.newState();
  s.earned = 1000;
  var events = [];
  for (var i = 0; i < 400 && !s.trend; i++) events = events.concat(R.tick(s, 1));
  assert(s.trend, 'a trend started');
  assert(events.some(function (e) { return e.type === 'trendStart'; }));
  var g = s.trend.good;
  var hot = R.price(s, g);
  for (var j = 0; j < 60; j++) R.tick(s, 1);
  assert(!s.trend || s.trend.good !== g || s.trend.left > 0);
  assert(R.price(s, g) < hot || (s.trend && s.trend.good === g));
});

test('going public resets the run and gives shares that raise prices', function () {
  var s = R.newState();
  assert.strictEqual(R.goPublic(s), null, 'too small to IPO');
  s.earned = s.lifetime = 4e8;
  s.money = 123;
  var shares = R.ipoShares(s);
  assert.strictEqual(shares, 20);
  var n = R.goPublic(s);
  assert.strictEqual(n.shares, 20);
  assert.strictEqual(n.money, 0);
  assert.strictEqual(n.sheep, 1);
  assert.strictEqual(n.runs, 2);
  close(n.lifetime, 4e8);
  close(R.price(n, 'wool'), R.price(R.newState(), 'wool') * 2);
});

test('reaching the goal fires a win once', function () {
  var s = R.newState();
  s.earned = R.WIN_EARNINGS;
  var ev = R.tick(s, 1);
  assert(ev.some(function (e) { return e.type === 'win'; }));
  assert(!R.tick(s, 1).some(function (e) { return e.type === 'win'; }));
  assert.strictEqual(R.title(s), 'Global fashion empire');
});

test('save and load round trip', function () {
  var s = R.newState();
  s.money = 42; s.workers.farmhand = 3; s.upgrades.stall = true; s.autosell.wool = true;
  var t = R.deserialize(R.serialize(s));
  assert.strictEqual(t.money, 42);
  assert.strictEqual(t.workers.farmhand, 3);
  assert.strictEqual(t.workers.tailor, 0);
  assert(t.upgrades.stall && t.autosell.wool);
  assert.strictEqual(R.deserialize('nonsense'), null);
  assert.strictEqual(R.deserialize('{"version":999}'), null);
});

test('offline progress is capped at 8 hours', function () {
  var s = R.newState();
  s.sheep = 5; s.workers.farmhand = 2; s.upgrades.stall = true; s.autosell.wool = true;
  var r = R.offline(s, 1e9);
  assert.strictEqual(r.seconds, R.OFFLINE_CAP_SECONDS);
  assert(r.earned > 0);
});

test('every worker and upgrade references real things', function () {
  R.WORKERS.forEach(function (w) {
    if (w.needs) assert(R.byId(R.UPGRADES, w.needs), w.id);
    assert(['wool', 'yarn', 'fabric', 'clothes', 'import'].indexOf(w.stage) >= 0, w.id);
  });
  var ids = {};
  R.UPGRADES.concat(R.WORKERS, R.LAND).forEach(function (x) { assert(!ids[x.id], 'dup ' + x.id); ids[x.id] = 1; });
});

console.log('\n' + passed + ' tests passed');
