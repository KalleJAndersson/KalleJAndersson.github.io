/* Run: node cottoncandy/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var CC = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('every hole shape has area 1 and contains its centre', function () {
  Object.keys(CC.SHAPES).forEach(function (k) {
    var u = CC.SHAPES[k].unit;
    assert(Math.abs(CC.polyArea(u) - 1) < 1e-6, k + ' area');
    assert(CC.pointInPoly(0, 0, u) || k === 'ell', k + ' centre');
  });
});

test('signed distance is positive inside and negative outside', function () {
  var sq = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];
  assert(Math.abs(CC.signedDist(0, 0, sq) - 1) < 1e-9);
  assert(Math.abs(CC.signedDist(3, 0, sq) + 2) < 1e-9);
});

test('same seed gives the same candy', function () {
  var a = CC.makeCandy(CC.rng(42)), b = CC.makeCandy(CC.rng(42));
  assert.strictEqual(JSON.stringify(a), JSON.stringify(b));
  assert(a.puffs.length > 80 && a.puffs.length < 220, 'puff count ' + a.puffs.length);
});

test('a fresh candy does not fit, and plucking the offenders makes it fit', function () {
  var s = CC.newRun(1); CC.startRound(s);
  var ev = CC.evaluate(s);
  assert(!ev.fits && ev.offenders.length > 0);
  ev.offenders.forEach(function (p) { p.alive = false; });
  var ev2 = CC.evaluate(s);
  assert(ev2.fits, 'fits after removing offenders');
  assert(ev2.score > 0);
});

test('plucking more lowers the score', function () {
  var s = CC.newRun(2); CC.startRound(s);
  CC.evaluate(s).offenders.forEach(function (p) { p.alive = false; });
  var before = CC.evaluate(s).score;
  var alive = s.candy.puffs.filter(function (p) { return p.alive; });
  alive.slice(0, 15).forEach(function (p) { p.alive = false; });
  assert(CC.evaluate(s).score < before);
});

test('pluck removes the puff under the cursor', function () {
  var s = CC.newRun(3); CC.startRound(s);
  var p = s.candy.puffs[s.candy.puffs.length - 1];
  var w = CC.puffWorld(s.candy, p);
  var removed = CC.pluck(s, w.x, w.y);
  assert(removed.indexOf(p) >= 0);
  assert.strictEqual(s.plucked, removed.length);
  assert.strictEqual(CC.pluck(s, 5000, 5000).length, 0, 'clicking empty space plucks nothing');
});

test('a splat scores 0 and resets the streak; scraper keeps 60%', function () {
  var s = CC.newRun(4); CC.startRound(s); s.streak = 3;
  var res = CC.doThrow(s);
  assert(!res.fits && res.score === 0 && s.streak === 0);
  var t = CC.newRun(4); CC.startRound(t); t.perks.push('scraper');
  var full = CC.evaluate(t);
  var r2 = CC.doThrow(t);
  assert(r2.scraped && r2.score > 0);
  assert(Math.abs(r2.score - Math.round(full.fluff * full.mult * 0.6)) <= 1);
});

test('round flow: win -> payout -> shop -> next round; lose after last throw', function () {
  var s = CC.newRun(5); CC.startRound(s);
  s.roundScore = s.quota;
  CC.evaluate(s).offenders.forEach(function (p) { p.alive = false; });
  CC.doThrow(s);
  assert.strictEqual(s.phase, 'roundWon');
  var coins = s.coins, pay = CC.payout(s);
  assert.strictEqual(s.coins, coins + pay.total);
  assert.strictEqual(s.phase, 'shop');
  assert.strictEqual(s.shop.length, 5);
  CC.leaveShop(s);
  assert.strictEqual(s.round, 2);
  for (var i = 0; i < 3; i++) CC.doThrow(s);
  assert.strictEqual(s.phase, 'gameOver');
});

test('shop: buying costs coins, respects slots, sells for half', function () {
  var s = CC.newRun(6); CC.startRound(s); s.coins = 100; CC.payout(s);
  var perkIdx = s.shop.findIndex(function (it) { return it.kind === 'perk'; });
  var id = s.shop[perkIdx].id, before = s.coins;
  assert(CC.buy(s, perkIdx));
  assert.strictEqual(s.coins, before - CC.PERKS[id].cost);
  assert(!CC.buy(s, perkIdx), 'cannot buy twice');
  s.powers = ['peek', 'peek', 'peek'];
  var powIdx = s.shop.findIndex(function (it) { return it.kind === 'power'; });
  assert.strictEqual(CC.canBuy(s, powIdx), 'full');
  var c = s.coins; CC.sellPerk(s, id);
  assert.strictEqual(s.coins, c + Math.floor(CC.PERKS[id].cost / 2));
});

test('powers: comb makes it fit, shoehorn widens, double dip doubles', function () {
  var s = CC.newRun(7); CC.startRound(s);
  s.powers = ['comb', 'doubleDip'];
  CC.usePower(s, 0);
  assert(CC.evaluate(s).fits);
  var single = CC.evaluate(s).score;
  CC.usePower(s, 0);
  assert(Math.abs(CC.evaluate(s).score - single * 2) <= 1);
  var t = CC.newRun(8); CC.startRound(t);
  var n = CC.evaluate(t).offenders.length;
  t.powers = ['shoehorn']; CC.usePower(t, 0);
  assert(CC.evaluate(t).offenders.length < n);
});

test('melting shrinks the candy over time, freezer stops it', function () {
  var s = CC.newRun(9); CC.startRound(s);
  CC.tick(s, 10);
  assert(s.candy.size < 1);
  var t = CC.newRun(9); CC.startRound(t); t.powers = ['freezer']; CC.usePower(t, 0);
  CC.tick(t, 10);
  assert.strictEqual(t.candy.size, 1);
});

test('quota rises each round and boss rounds are a bit lower', function () {
  for (var r = 2; r <= 20; r++) assert(CC.quota(r) > CC.quota(r - 1));
  assert(CC.quota(4, true) < CC.quota(4));
});

console.log(passed + ' tests passed');
